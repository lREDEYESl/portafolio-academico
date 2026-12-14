document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.getElementById("rpgSidebar");
    const toggle = document.getElementById("rpgSidebarToggle");
    const backdrop = document.getElementById("rpgSidebarBackdrop");
    const dockToggle = document.getElementById("rpgDockToggle");

    function setSidebar(open) {
        if (!sidebar) {
            return;
        }
        sidebar.classList.toggle("is-open", open);
        if (toggle) {
            toggle.setAttribute("aria-expanded", String(open));
        }
        if (dockToggle) {
            dockToggle.setAttribute("aria-expanded", String(open));
        }
        if (backdrop) {
            backdrop.hidden = !open;
        }
        document.body.style.overflow = open && window.matchMedia("(max-width: 991.98px)").matches
            ? "hidden"
            : "";
    }

    function toggleSidebar() {
        setSidebar(!sidebar.classList.contains("is-open"));
    }

    if (sidebar && toggle) {
        toggle.addEventListener("click", toggleSidebar);
        if (dockToggle) {
            dockToggle.addEventListener("click", toggleSidebar);
        }
        if (backdrop) {
            backdrop.addEventListener("click", () => setSidebar(false));
        }
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                setSidebar(false);
            }
        });
        window.addEventListener("resize", () => {
            if (window.matchMedia("(min-width: 992px)").matches) {
                setSidebar(false);
            }
        });
    }

    function lightbox() {
        const MIN_SCALE = 0.5;
        const MAX_SCALE = 3.5;
        const STEP = 0.25;

        let dialog = document.getElementById("cyberLightbox");
        if (!dialog) {
            dialog = document.createElement("dialog");
            dialog.id = "cyberLightbox";
            dialog.className = "cyber-lightbox";
            dialog.setAttribute("aria-label", "Visor de imágenes");
            dialog.innerHTML =
                '<div class="cyber-lightbox-bar">' +
                '<span class="cyber-lightbox-title">SCANNER // FULL SCREEN</span>' +
                '<div class="cyber-lightbox-tools" role="toolbar" aria-label="Controles de zoom">' +
                '<button type="button" class="cyber-lightbox-btn" data-zoom="out" aria-label="Alejar">-</button>' +
                '<output class="cyber-lightbox-level" aria-live="polite">100%</output>' +
                '<button type="button" class="cyber-lightbox-btn" data-zoom="in" aria-label="Acercar">+</button>' +
                '<button type="button" class="cyber-lightbox-btn" data-zoom="reset" aria-label="Ajustar al 100%">Ajustar</button>' +
                '<button type="button" class="cyber-lightbox-btn cyber-lightbox-close" data-lightbox-close>Cerrar</button>' +
                "</div>" +
                "</div>" +
                '<div class="cyber-lightbox-stage">' +
                '<img alt="Vista previa del archivo" draggable="false">' +
                "</div>";
            document.body.appendChild(dialog);
        }
        const img = dialog.querySelector("img");
        const stage = dialog.querySelector(".cyber-lightbox-stage");
        const level = dialog.querySelector(".cyber-lightbox-level");
        const closeBtn = dialog.querySelector("[data-lightbox-close]");

        const view = { scale: 1, x: 0, y: 0 };
        let drag = null;
        let pinch = null;
        let lastTap = 0;

        function clampOffsets() {
            const maxX = Math.max(0, (img.offsetWidth * view.scale - stage.clientWidth) / 2);
            const maxY = Math.max(0, (img.offsetHeight * view.scale - stage.clientHeight) / 2);
            view.x = Math.min(maxX, Math.max(-maxX, view.x));
            view.y = Math.min(maxY, Math.max(-maxY, view.y));
        }

        function render() {
            if (view.scale <= 1) {
                view.x = 0;
                view.y = 0;
            }
            clampOffsets();
            img.style.transform = "translate(" + view.x + "px, " + view.y + "px) scale(" + view.scale + ")";
            level.textContent = Math.round(view.scale * 100) + "%";
            stage.classList.toggle("is-zoomed", view.scale > 1);
        }

        function stagePoint(clientX, clientY) {
            const rect = stage.getBoundingClientRect();
            return {
                x: clientX - rect.left - rect.width / 2,
                y: clientY - rect.top - rect.height / 2
            };
        }

        function zoomTo(nextScale, point) {
            const target = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
            const anchor = point || { x: 0, y: 0 };
            const ratio = target / view.scale;
            view.x = anchor.x - (anchor.x - view.x) * ratio;
            view.y = anchor.y - (anchor.y - view.y) * ratio;
            view.scale = target;
            render();
        }

        function reset() {
            view.scale = 1;
            view.x = 0;
            view.y = 0;
            render();
        }

        function toggleZoom(point) {
            if (view.scale === 1) {
                zoomTo(2, point);
            } else {
                reset();
            }
        }

        function open(src, alt) {
            img.src = src;
            img.alt = alt || "Vista previa";
            reset();
            if (typeof dialog.showModal === "function") {
                dialog.showModal();
            }
        }

        function close() {
            if (dialog.open) {
                dialog.close();
            }
        }

        closeBtn.addEventListener("click", close);
        dialog.addEventListener("close", () => {
            img.removeAttribute("src");
            drag = null;
            pinch = null;
            stage.classList.remove("is-dragging");
            reset();
        });
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) {
                close();
            }
        });

        dialog.querySelectorAll("[data-zoom]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const action = btn.getAttribute("data-zoom");
                if (action === "in") {
                    zoomTo(view.scale + STEP);
                } else if (action === "out") {
                    zoomTo(view.scale - STEP);
                } else {
                    reset();
                }
            });
        });

        img.addEventListener("load", reset);
        window.addEventListener("resize", () => {
            if (dialog.open) {
                render();
            }
        });

        stage.addEventListener("wheel", (event) => {
            event.preventDefault();
            const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
            zoomTo(view.scale * factor, stagePoint(event.clientX, event.clientY));
        }, { passive: false });

        img.addEventListener("dblclick", (event) => {
            event.preventDefault();
            toggleZoom(stagePoint(event.clientX, event.clientY));
        });

        stage.addEventListener("mousedown", (event) => {
            if (event.button !== 0 || view.scale <= 1) {
                return;
            }
            event.preventDefault();
            drag = { startX: event.clientX, startY: event.clientY, x: view.x, y: view.y };
            stage.classList.add("is-dragging");
        });
        window.addEventListener("mousemove", (event) => {
            if (!drag) {
                return;
            }
            view.x = drag.x + (event.clientX - drag.startX);
            view.y = drag.y + (event.clientY - drag.startY);
            render();
        });
        window.addEventListener("mouseup", () => {
            drag = null;
            stage.classList.remove("is-dragging");
        });

        function touchDistance(touches) {
            return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
        }

        function touchCenter(touches) {
            return stagePoint(
                (touches[0].clientX + touches[1].clientX) / 2,
                (touches[0].clientY + touches[1].clientY) / 2
            );
        }

        stage.addEventListener("touchstart", (event) => {
            if (event.touches.length === 2) {
                drag = null;
                pinch = { distance: touchDistance(event.touches), scale: view.scale };
                return;
            }
            if (event.touches.length !== 1) {
                return;
            }
            const touch = event.touches[0];
            drag = { startX: touch.clientX, startY: touch.clientY, x: view.x, y: view.y, moved: false };
            if (view.scale > 1) {
                stage.classList.add("is-dragging");
            }
        }, { passive: true });

        stage.addEventListener("touchmove", (event) => {
            if (pinch && event.touches.length === 2) {
                event.preventDefault();
                const next = pinch.scale * (touchDistance(event.touches) / pinch.distance);
                zoomTo(next, touchCenter(event.touches));
                return;
            }
            if (!drag || event.touches.length !== 1) {
                return;
            }
            const touch = event.touches[0];
            const dx = touch.clientX - drag.startX;
            const dy = touch.clientY - drag.startY;
            if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                drag.moved = true;
            }
            if (view.scale <= 1) {
                return;
            }
            event.preventDefault();
            view.x = drag.x + dx;
            view.y = drag.y + dy;
            render();
        }, { passive: false });

        stage.addEventListener("touchend", (event) => {
            if (pinch && event.touches.length < 2) {
                pinch = null;
            }
            if (drag && event.touches.length === 0) {
                const now = Date.now();
                const touch = event.changedTouches[0];
                if (!drag.moved && touch && now - lastTap < 300) {
                    toggleZoom(stagePoint(touch.clientX, touch.clientY));
                    lastTap = 0;
                } else if (!drag.moved) {
                    lastTap = now;
                }
                drag = null;
                stage.classList.remove("is-dragging");
            }
        });

        dialog.addEventListener("keydown", (event) => {
            if (event.key === "+" || event.key === "=") {
                event.preventDefault();
                zoomTo(view.scale + STEP);
            } else if (event.key === "-" || event.key === "_") {
                event.preventDefault();
                zoomTo(view.scale - STEP);
            } else if (event.key === "0") {
                event.preventDefault();
                reset();
            } else if (event.key === "Escape") {
                event.preventDefault();
                close();
            }
        });

        document.querySelectorAll("[data-lightbox]").forEach((el) => {
            el.addEventListener("click", (event) => {
                event.preventDefault();
                const src = el.getAttribute("data-lightbox");
                if (!src) {
                    return;
                }
                const alt = el.getAttribute("data-lightbox-alt") || "";
                const isImage = /\.(png|jpe?g|gif|webp)(\?|#|$)/i.test(src);
                if (!isImage) {
                    window.open(src, "_blank", "noopener");
                    return;
                }
                open(src, alt);
            });
        });
    }

    lightbox();
});
