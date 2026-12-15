// Marca que el JS está activo (el CSS usa esta clase para animaciones y estados)
// (el <head> ya hace lo mismo con un script inline antes del primer dibujo; esto queda como red de seguridad)
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {

    // Formatea un número con dos dígitos: 1 -> "01", 12 -> "12"
    const pad = (n) => String(n).padStart(2, "0");

    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // =====================================
    // CARRUSEL PRINCIPAL
    // (scroll horizontal nativo: en celular se desliza con el dedo,
    //  en pantallas grandes se usan las flechas o el teclado)
    // =====================================

    const container = document.querySelector(".carousel-container");
    const track = document.querySelector("#carouselTrack");
    const cards = document.querySelectorAll(".cabin-card");

    const prevBtn = document.querySelector(".carousel-btn.prev");
    const nextBtn = document.querySelector(".carousel-btn.next");

    let currentIndex = 0;

    // Medidas del carrusel: se leen una sola vez (y al cambiar el tamaño),
    // no en cada scroll, para no forzar al navegador a recalcular el diseño
    let paso = 0;       // distancia de scroll entre una tarjeta y la siguiente
    let maxScroll = 0;  // scroll máximo posible

    function medir() {
        if (!track || cards.length === 0) return;
        paso = cards.length < 2 ? track.clientWidth : cards[1].offsetLeft - cards[0].offsetLeft;
        maxScroll = track.scrollWidth - track.clientWidth;
    }

    function cardStep() {
        return paso || 1;
    }

    // Qué cabaña está en foco según la posición del scroll
    function getIndex() {
        // la última tarjeta no siempre puede alinearse al borde: si llegó al final, es la última
        if (track.scrollLeft >= maxScroll - 4) return cards.length - 1;

        return Math.round(track.scrollLeft / cardStep());
    }

    function goTo(i) {
        const index = Math.max(0, Math.min(cards.length - 1, i));

        track.scrollTo({
            left: index * paso,
            behavior: reducirMovimiento ? "auto" : "smooth"
        });
    }

    function updateUI() {

        currentIndex = getIndex();

        cards.forEach((card, i) => {
            card.classList.toggle("is-active", i === currentIndex);
        });

        // Las flechas se apagan en el primero y en el último
        if (prevBtn) prevBtn.disabled = currentIndex === 0;
        if (nextBtn) nextBtn.disabled = currentIndex === cards.length - 1;

    }

    if (track && cards.length > 0) {

        // Actualiza mientras se desliza (una vez por frame, para no frenar el scroll)
        let esperando = false;

        track.addEventListener("scroll", () => {
            if (esperando) return;
            esperando = true;
            requestAnimationFrame(() => {
                updateUI();
                esperando = false;
            });
        }, { passive: true });

        // BOTONES
        if (nextBtn) nextBtn.addEventListener("click", () => goTo(currentIndex + 1));
        if (prevBtn) prevBtn.addEventListener("click", () => goTo(currentIndex - 1));

        // TECLADO (flechas izquierda / derecha con el foco dentro del carrusel)
        if (container) {
            container.addEventListener("keydown", (e) => {
                if (e.key === "ArrowRight") goTo(currentIndex + 1);
                if (e.key === "ArrowLeft") goTo(currentIndex - 1);
            });
        }

        // Al cambiar el tamaño de la pantalla, se vuelve a alinear
        // (con una pausa de 150 ms y sin animación, para evitar saltos en celular
        //  cuando se esconde o aparece la barra del navegador)
        let temporizador;

        window.addEventListener("resize", () => {
            clearTimeout(temporizador);
            temporizador = setTimeout(() => {
                medir();
                track.scrollTo({
                    left: currentIndex * paso,
                    behavior: "instant"
                });
                updateUI();
            }, 150);
        });

        // Primera medición cuando el navegador ya terminó de calcular el diseño
        requestAnimationFrame(() => {
            medir();
            updateUI();
        });

    }


    // Visor a pantalla completa (se define más abajo; lo usan las fotos de las cabañas
    // y la galería de Entorno): abrirVisorConLista(fotos, indice, alCambiar)
    let abrirVisorConLista = null;

    // =====================================
    // GALERÍAS INTERNAS
    // =====================================

    document.querySelectorAll(".cabin-gallery").forEach(gallery => {

        const images = gallery.querySelectorAll("img");

        const prev = gallery.querySelector(".gallery-prev");
        const next = gallery.querySelector(".gallery-next");

        const photoCounter = gallery.querySelector(".gallery-counter");

        if (images.length === 0) return;

        let index = 0;


        function showImage() {

            images.forEach(img => {
                img.classList.remove("active");
                img.tabIndex = -1;
            });

            images[index].classList.add("active");
            images[index].tabIndex = 0;

            if (photoCounter) {
                photoCounter.textContent = `${pad(index + 1)} / ${pad(images.length)}`;
            }

        }

        function nextImage() {
            index = (index + 1) % images.length;
            showImage();
        }

        function prevImage() {
            index = (index - 1 + images.length) % images.length;
            showImage();
        }


        if (next) next.addEventListener("click", nextImage);
        if (prev) prev.addEventListener("click", prevImage);


        // Tocar la foto la agranda en el visor (el visor muestra solo las fotos de esta cabaña)
        function ampliar() {
            if (!abrirVisorConLista) return;

            const fotos = Array.from(images, img => ({ src: img.src, alt: img.alt }));

            // al cambiar de foto en el visor, la galería de la tarjeta queda en la misma
            abrirVisorConLista(fotos, index, (i) => {
                index = i;
                showImage();
            });
        }

        images.forEach(img => {
            img.setAttribute("role", "button");
            img.addEventListener("click", ampliar);
            img.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    ampliar();
                }
            });
        });


        // Con el foco dentro de la galería, las flechas cambian de foto
        // (stopPropagation evita que además cambie de cabaña)

        gallery.addEventListener("keydown", (e) => {

            if (e.key === "ArrowRight") {
                nextImage();
                e.stopPropagation();
            }

            if (e.key === "ArrowLeft") {
                prevImage();
                e.stopPropagation();
            }

        });


        showImage();

    });


    // =====================================
    // GALERÍA ENTORNO
    // =====================================

    const items = document.querySelectorAll(".entorno-item");

    // Animación de entrada al hacer scroll
    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entradas) => {

            entradas.forEach(e => {
                if (e.isIntersecting) {
                    e.target.classList.add("visible");
                    observer.unobserve(e.target);
                }
            });

        }, { threshold: 0.1 });

        items.forEach(item => observer.observe(item));

    } else {
        items.forEach(item => item.classList.add("visible"));
    }


    // Visor a pantalla completa

    const visor = document.getElementById("visor");

    if (visor && items.length > 0) {

        const visorImg = visor.querySelector("img");
        const visorTexto = visor.querySelector(".visor-texto");

        let actual = 0;
        let anterior = null;   // el elemento que tenía el foco antes de abrir el visor
        let lista = [];        // fotos que muestra el visor: [{ src, alt }]
        let alCambiar = null;  // aviso opcional cuando cambia la foto

        function mostrarFoto(i) {
            actual = (i + lista.length) % lista.length;
            visorImg.src = lista[actual].src;
            visorImg.alt = lista[actual].alt;
            visorTexto.textContent = lista[actual].alt;
            if (alCambiar) alCambiar(actual);
        }

        function abrirVisor(fotos, i, cb) {
            anterior = document.activeElement;
            lista = fotos;
            alCambiar = cb || null;
            mostrarFoto(i);
            visor.classList.add("activo");
            visor.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
            visor.querySelector(".visor-cerrar").focus();
        }

        function cerrarVisor() {
            visor.classList.remove("activo");
            visor.setAttribute("aria-hidden", "true");
            document.body.style.overflow = "";
            if (anterior) anterior.focus();
        }

        // Las fotos de la galería Entorno, en el formato que usa el visor
        function fotosEntorno() {
            return Array.from(items, item => {
                const img = item.querySelector("img");
                return { src: img.src, alt: img.alt };
            });
        }

        items.forEach((item, i) => {
            item.addEventListener("click", () => abrirVisor(fotosEntorno(), i));

            // Accesible con teclado: Tab para llegar, Enter o espacio para abrir
            item.tabIndex = 0;
            item.setAttribute("role", "button");
            item.setAttribute("aria-label", "Ampliar foto");
            item.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    abrirVisor(fotosEntorno(), i);
                }
            });
        });

        abrirVisorConLista = abrirVisor;

        visor.querySelector(".visor-cerrar").addEventListener("click", cerrarVisor);
        visor.querySelector(".visor-prev").addEventListener("click", () => mostrarFoto(actual - 1));
        visor.querySelector(".visor-next").addEventListener("click", () => mostrarFoto(actual + 1));

        // Clic en el fondo oscuro cierra el visor
        visor.addEventListener("click", (e) => {
            if (e.target === visor) cerrarVisor();
        });

        // Teclado: Esc cierra, flechas cambian de foto
        document.addEventListener("keydown", (e) => {

            if (!visor.classList.contains("activo")) return;

            if (e.key === "Escape") cerrarVisor();
            if (e.key === "ArrowLeft") mostrarFoto(actual - 1);
            if (e.key === "ArrowRight") mostrarFoto(actual + 1);

            // Tab da la vuelta dentro del visor, sin salir a la página
            if (e.key === "Tab") {
                const botones = visor.querySelectorAll("button");
                const primero = botones[0];
                const ultimo = botones[botones.length - 1];

                if (e.shiftKey && document.activeElement === primero) {
                    e.preventDefault();
                    ultimo.focus();
                } else if (!e.shiftKey && document.activeElement === ultimo) {
                    e.preventDefault();
                    primero.focus();
                }
            }

        });

    }

});

// Menú de 3 líneas en celular
document.addEventListener("DOMContentLoaded", () => {
    const boton = document.querySelector(".menu-btn");
    const menu = document.querySelector("header nav");
    if (!boton || !menu) return;

    function cambiar(abrir) {
        menu.classList.toggle("abierto", abrir);
        boton.setAttribute("aria-expanded", String(abrir));
        boton.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
    }

    boton.addEventListener("click", () => cambiar(!menu.classList.contains("abierto")));

    // Se cierra al elegir una sección, al tocar afuera o con Escape
    menu.addEventListener("click", (e) => {
        if (e.target.closest("a")) cambiar(false);
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest("header")) cambiar(false);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("abierto")) {
            cambiar(false);
            boton.focus();
        }
    });
});

// Videos de Entorno: se reproducen solo cuando están a la vista
(function () {
  const videos = document.querySelectorAll('.entorno-video video');
  if (videos.length === 0) return;

  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Con controles, la persona puede pausar o reproducir cada uno a mano
  videos.forEach(v => { v.controls = true; });

  // Con "reducir movimiento" (o sin IntersectionObserver) no se reproducen solos
  if (reducir || !("IntersectionObserver" in window)) return;

  const io = new IntersectionObserver((entradas) => {
    entradas.forEach(e => {
      if (e.isIntersecting) {
        e.target.play().catch(() => {});
      } else {
        e.target.pause();
      }
    });
  }, { threshold: 0.4 });

  videos.forEach(v => io.observe(v));
})();
