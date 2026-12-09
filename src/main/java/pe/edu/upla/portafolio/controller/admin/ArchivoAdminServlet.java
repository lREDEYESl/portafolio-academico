package pe.edu.upla.portafolio.controller.admin;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.Part;
import pe.edu.upla.portafolio.dao.ArchivoDAO;
import pe.edu.upla.portafolio.dao.TareaDAO;
import pe.edu.upla.portafolio.model.Archivo;
import pe.edu.upla.portafolio.model.Tarea;
import pe.edu.upla.portafolio.service.SupabaseStorageService;

import java.io.File;
import java.io.IOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@WebServlet(name = "ArchivoAdminServlet", urlPatterns = {"/admin/archivos"})
@MultipartConfig(
        fileSizeThreshold = 1024 * 1024 * 2,
        maxFileSize = 1024 * 1024 * 10,
        maxRequestSize = 1024 * 1024 * 50
)
public class ArchivoAdminServlet extends HttpServlet {

    private static final Set<String> EXTENSIONES = Set.of(".pdf", ".png", ".jpg", ".jpeg", ".doc", ".docx");

    private final ArchivoDAO archivoDAO = new ArchivoDAO();
    private final TareaDAO tareaDAO = new TareaDAO();
    private final SupabaseStorageService storageService = new SupabaseStorageService();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        try {
            List<Archivo> archivos = archivoDAO.listarTodos();
            List<Tarea> tareas = tareaDAO.listarTodas();
            request.setAttribute("archivos", archivos);
            request.setAttribute("tareas", tareas);
            request.setAttribute("pageTitle", "Archivos | Administración");
            request.getRequestDispatcher("/WEB-INF/views/admin/archivos.jsp").forward(request, response);
        } catch (SQLException e) {
            throw new ServletException("No se pudieron cargar los archivos.", e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws IOException, ServletException {
        request.setCharacterEncoding("UTF-8");
        String ctx = request.getContextPath();
        String action = request.getParameter("action");

        try {
            if ("eliminar".equals(action)) {
                eliminarConStorage(Integer.parseInt(request.getParameter("id")));
            } else {
                guardarArchivo(request);
            }
            response.sendRedirect(ctx + "/admin/archivos");
        } catch (SQLException | IllegalArgumentException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw new ServletException("No se pudo procesar el archivo.", e);
        }
    }

    private void guardarArchivo(HttpServletRequest request)
            throws SQLException, IOException, ServletException, InterruptedException {
        String idArchivo = request.getParameter("idArchivo");
        if (idArchivo != null && !idArchivo.isBlank()) {
            actualizarArchivo(request, Integer.parseInt(idArchivo.trim()));
            return;
        }
        if (quiereEnlace(request)) {
            archivoDAO.insertar(leerEnlace(request));
            return;
        }
        Archivo nuevo = leerYSubirArchivo(request, true);
        archivoDAO.insertar(nuevo);
    }

    private void actualizarArchivo(HttpServletRequest request, int id)
            throws SQLException, IOException, ServletException, InterruptedException {
        Archivo existente = archivoDAO.obtenerPorId(id);
        if (existente == null) {
            throw new ServletException("El archivo a editar no existe.");
        }

        String nombreVisible = request.getParameter("nombre");
        if (nombreVisible == null || nombreVisible.isBlank()) {
            nombreVisible = existente.getNombre();
        }

        boolean eraEnlace = existente.isEnlaceExterno();
        String urlAnterior = existente.getUrl();
        existente.setId((long) id);
        existente.setNombre(nombreVisible.trim());
        existente.setEntidadTipo("TAREA");
        existente.setEntidadId(Long.parseLong(request.getParameter("tarea_id")));

        if (quiereEnlace(request)) {
            existente.setUrl(normalizarEnlace(request.getParameter("enlace")));
            archivoDAO.actualizar(existente);
            if (!eraEnlace) {
                borrarStorage(urlAnterior);
            }
            return;
        }

        if (eraEnlace && !tieneArchivoNuevo(request.getPart("archivo"))) {
            throw new ServletException("Debe seleccionar un archivo para reemplazar el enlace.");
        }

        if (tieneArchivoNuevo(request.getPart("archivo"))) {
            Archivo subido = leerYSubirArchivo(request, false);
            existente.setUrl(subido.getUrl());
            archivoDAO.actualizar(existente);
            if (!eraEnlace) {
                borrarStorage(urlAnterior);
            }
            return;
        }

        archivoDAO.actualizar(existente);
    }

    private boolean quiereEnlace(HttpServletRequest request) {
        return "enlace".equalsIgnoreCase(request.getParameter("tipo"));
    }

    private Archivo leerEnlace(HttpServletRequest request) throws ServletException {
        String nombreVisible = request.getParameter("nombre");
        if (nombreVisible == null || nombreVisible.isBlank()) {
            throw new ServletException("Debe indicar un nombre para el enlace.");
        }

        Archivo archivo = new Archivo();
        archivo.setEntidadTipo("TAREA");
        archivo.setEntidadId(Long.parseLong(request.getParameter("tarea_id")));
        archivo.setNombre(nombreVisible.trim());
        archivo.setUrl(normalizarEnlace(request.getParameter("enlace")));
        return archivo;
    }

    private String normalizarEnlace(String raw) throws ServletException {
        if (raw == null || raw.isBlank()) {
            throw new ServletException("Debe indicar un enlace.");
        }
        String valor = raw.trim();
        if (!valor.regionMatches(true, 0, "http://", 0, 7)
                && !valor.regionMatches(true, 0, "https://", 0, 8)) {
            valor = "https://" + valor;
        }
        if (valor.length() > 2000) {
            throw new ServletException("El enlace supera los 2000 caracteres.");
        }

        URI uri;
        try {
            uri = new URI(valor);
        } catch (URISyntaxException e) {
            throw new ServletException("El enlace no es válido.");
        }
        String scheme = uri.getScheme();
        if (scheme == null
                || (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))
                || uri.getHost() == null
                || uri.getHost().isBlank()) {
            throw new ServletException("El enlace debe apuntar a una página http o https.");
        }
        return valor;
    }

    private void borrarStorage(String url) throws ServletException, InterruptedException {
        try {
            storageService.eliminarArchivoFisico(url);
        } catch (IOException e) {
            throw new ServletException(
                    "El registro se actualizó, pero no se pudo borrar el archivo anterior en Storage.", e);
        }
    }

    private boolean tieneArchivoNuevo(Part filePart) {
        return filePart != null
                && filePart.getSize() > 0
                && filePart.getSubmittedFileName() != null
                && !filePart.getSubmittedFileName().isBlank();
    }

    private Archivo leerYSubirArchivo(HttpServletRequest request, boolean obligatorio)
            throws IOException, ServletException, InterruptedException {
        Part filePart = request.getPart("archivo");
        if (!tieneArchivoNuevo(filePart)) {
            if (obligatorio) {
                throw new ServletException("Debe seleccionar un archivo.");
            }
            throw new ServletException("No se recibió un archivo nuevo.");
        }

        String originalName = new File(filePart.getSubmittedFileName()).getName();
        String extension = extensionDe(originalName);
        if (!EXTENSIONES.contains(extension)) {
            throw new ServletException("Formato no permitido. Use PDF, PNG, JPG, DOC o DOCX.");
        }

        String baseName = originalName.substring(0, originalName.length() - extension.length());
        String safeBase = baseName.replaceAll("[^a-zA-Z0-9_-]", "_").replaceAll("_+", "_");
        if (safeBase.isBlank() || "_".equals(safeBase)) {
            safeBase = "archivo";
        }
        String nombreUnico = UUID.randomUUID() + "_" + safeBase + extension;
        byte[] bytes = filePart.getInputStream().readAllBytes();
        String urlPublica = storageService.subir(bytes, nombreUnico, filePart.getContentType());

        String nombreVisible = request.getParameter("nombre");
        if (nombreVisible == null || nombreVisible.isBlank()) {
            nombreVisible = safeBase + extension;
        }

        Archivo archivo = new Archivo();
        archivo.setEntidadTipo("TAREA");
        archivo.setEntidadId(Long.parseLong(request.getParameter("tarea_id")));
        archivo.setNombre(nombreVisible.trim());
        archivo.setUrl(urlPublica);
        return archivo;
    }

    private void eliminarConStorage(int id) throws SQLException, ServletException, InterruptedException {
        Archivo existente = archivoDAO.obtenerPorId(id);
        if (existente == null) {
            return;
        }
        if (!existente.isEnlaceExterno()) {
            try {
                storageService.eliminarArchivoFisico(existente.getUrl());
            } catch (IOException e) {
                throw new ServletException(
                        "No se pudo eliminar el archivo físico en Storage. El registro en PostgreSQL se conservó.", e);
            }
        }
        archivoDAO.eliminar(id);
    }

    private String extensionDe(String fileName) {
        int punto = fileName.lastIndexOf('.');
        if (punto < 0 || punto == fileName.length() - 1) {
            return "";
        }
        return fileName.substring(punto).toLowerCase(Locale.ROOT);
    }
}
