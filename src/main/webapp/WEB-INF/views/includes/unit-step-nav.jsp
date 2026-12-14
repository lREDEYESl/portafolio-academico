<div class="nav-dock-row is-units" role="group" aria-label="Unidad anterior y siguiente">
    <c:choose>
        <c:when test="${not empty unidadAnterior}">
            <a class="nav-dock-chip is-prev"
               href="${pageContext.request.contextPath}/unidad/detalle?id=${unidadAnterior.id}">
                <span aria-hidden="true">«</span> Unidad anterior
            </a>
        </c:when>
        <c:otherwise>
            <span class="nav-dock-chip is-prev is-disabled" aria-disabled="true">
                <span aria-hidden="true">«</span> Unidad anterior
            </span>
        </c:otherwise>
    </c:choose>
    <a class="nav-dock-chip is-center" href="${pageContext.request.contextPath}/unidades">
        <i class="fa-solid fa-layer-group" aria-hidden="true"></i> Todas las unidades
    </a>
    <c:choose>
        <c:when test="${not empty unidadSiguiente}">
            <a class="nav-dock-chip is-next"
               href="${pageContext.request.contextPath}/unidad/detalle?id=${unidadSiguiente.id}">
                Unidad siguiente <span aria-hidden="true">»</span>
            </a>
        </c:when>
        <c:otherwise>
            <span class="nav-dock-chip is-next is-disabled" aria-disabled="true">
                Unidad siguiente <span aria-hidden="true">»</span>
            </span>
        </c:otherwise>
    </c:choose>
</div>
