// Marca que el JS está activo (el CSS usa esta clase para animaciones y estados)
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

    const counter = document.querySelector("#carouselCounter");
    const progress = document.querySelector("#carouselProgress");

    let currentIndex = 0;

    // Distancia de scroll entre una tarjeta y la siguiente
    function cardStep() {
        if (cards.length < 2) return track.clientWidth;
        return cards[1].offsetLeft - cards[0].offsetLeft;
    }

    // Qué cabaña está en foco según la posición del scroll
    function getIndex() {
        const max = track.scrollWidth - track.clientWidth;

        // la última tarjeta no siempre puede alinearse al borde: si llegó al final, es la última
        if (track.scrollLeft >= max - 4) return cards.length - 1;

        return Math.round(track.scrollLeft / cardStep());
    }

    function goTo(i) {
        const index = Math.max(0, Math.min(cards.length - 1, i));

        track.scrollTo({
            left: cards[index].offsetLeft - cards[0].offsetLeft,
            behavior: reducirMovimiento ? "auto" : "smooth"
        });
    }

    function updateUI() {

        currentIndex = getIndex();

        cards.forEach((card, i) => {
            card.classList.toggle("is-active", i === currentIndex);
        });

        if (counter) {
            counter.textContent = `${pad(currentIndex + 1)} / ${pad(cards.length)}`;
        }

        if (progress) {
            progress.style.width = `${((currentIndex + 1) / cards.length) * 100}%`;
        }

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
        window.addEventListener("resize", () => {
            goTo(currentIndex);
            updateUI();
        });

        updateUI();

    }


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

            images.forEach(img => img.classList.remove("active"));

            images[index].classList.add("active");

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

        function mostrarFoto(i) {
            actual = (i + items.length) % items.length;
            const img = items[actual].querySelector("img");
            visorImg.src = img.src;
            visorImg.alt = img.alt;
            visorTexto.textContent = img.alt;
        }

        function abrirVisor(i) {
            mostrarFoto(i);
            visor.classList.add("activo");
            visor.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
        }

        function cerrarVisor() {
            visor.classList.remove("activo");
            visor.setAttribute("aria-hidden", "true");
            document.body.style.overflow = "";
        }

        items.forEach((item, i) => {
            item.addEventListener("click", () => abrirVisor(i));

            // Accesible con teclado: Tab para llegar, Enter o espacio para abrir
            item.tabIndex = 0;
            item.setAttribute("role", "button");
            item.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    abrirVisor(i);
                }
            });
        });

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

// Videos de Entorno: se ven en su mismo cuadrado
(function () {
  const videos = document.querySelectorAll('.entorno-videos video');

  videos.forEach(function (video) {
    video.controls = true;

    video.addEventListener('play', function () {
      videos.forEach(function (otro) {
        if (otro !== video) otro.pause();
      });
    });
  });
})();