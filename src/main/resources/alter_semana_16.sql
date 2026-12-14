-- Agrega la Semana 16 a la Unidad IV sin tocar el resto de los datos.
-- Idempotente: no inserta una segunda fila si el título ya existe.

INSERT INTO semanas (unidad_id, titulo, contenido)
SELECT u.id,
       'Semana 16',
       'Sustentación final del portafolio: presentación de la arquitectura implementada, consolidación de evidencias y revisión del cumplimiento de estándares.'
FROM unidades u
WHERE u.titulo LIKE 'Unidad IV:%'
  AND NOT EXISTS (
      SELECT 1 FROM semanas s WHERE s.titulo = 'Semana 16'
  );
