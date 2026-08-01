import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Styleguide v1.1 | GLB Studio",
  description: "Guía visual y técnica para desarrollar interfaces de GLB Studio.",
};

const colors = [
  { name: "Background", token: "--bg", value: "#080b12", className: "is-bg" },
  {
    name: "Surface",
    token: "--surface-strong",
    value: "#121826",
    className: "is-surface",
  },
  { name: "Text", token: "--text", value: "#f5f7fb", className: "is-text" },
  { name: "Muted", token: "--muted", value: "#aab4c8", className: "is-muted" },
  { name: "Accent", token: "--accent", value: "#8da2ff", className: "is-accent" },
  {
    name: "Accent 2",
    token: "--accent-2",
    value: "#7ee7d5",
    className: "is-accent-2",
  },
  { name: "Danger", token: "--danger", value: "#ff8a9a", className: "is-danger" },
  {
    name: "Success",
    token: "--success",
    value: "#80e7b5",
    className: "is-success",
  },
];

const spacing = [
  { size: "4", label: "Micro" },
  { size: "8", label: "Compacto" },
  { size: "12", label: "Control" },
  { size: "16", label: "Base" },
  { size: "24", label: "Grupo" },
  { size: "32", label: "Sección" },
  { size: "48", label: "Bloque" },
];

const navigation = [
  ["01", "Principios", "principios"],
  ["02", "Color", "color"],
  ["03", "Tipografía", "tipografia"],
  ["04", "Espaciado", "espaciado"],
  ["05", "Componentes", "componentes"],
  ["06", "Estados", "estados"],
  ["07", "Responsive", "responsive"],
  ["08", "Checklist", "checklist"],
  ["09", "Producto", "producto"],
];

function SectionTitle({
  index,
  title,
  copy,
}: {
  index: string;
  title: string;
  copy: string;
}) {
  return (
    <header className="sg-section__head">
      <span>{index}</span>
      <div>
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
    </header>
  );
}

export default function StyleguidePage() {
  return (
    <main className="styleguide-page" id="top">
      <header className="sg-topbar">
        <div className="sg-topbar__inner">
          <Link className="app-brand" href="/" aria-label="Volver a GLB Studio">
            <span className="app-brand__mark">3D</span>
            <span>GLB Studio</span>
          </Link>
          <Link className="sg-topbar__back" href="/">
            Volver a la app
            <span aria-hidden="true">&gt;</span>
          </Link>
        </div>
      </header>

      <section className="sg-hero">
        <div className="sg-hero__content">
          <p className="sg-kicker">Sistema de diseño / v1.0</p>
          <h1>Styleguide</h1>
          <p>
            La referencia visual y técnica para construir experiencias coherentes
            dentro de GLB Studio.
          </p>
          <div className="sg-hero__meta">
            <span>Mobile-first</span>
            <span>Dark interface</span>
            <span>3D focused</span>
          </div>
        </div>
        <div className="sg-hero__art" aria-hidden="true">
          <span className="sg-orbit sg-orbit--one" />
          <span className="sg-orbit sg-orbit--two" />
          <span className="sg-orbit sg-orbit--three" />
          <strong>GLB</strong>
        </div>
      </section>

      <div className="sg-shell">
        <nav className="sg-nav" aria-label="Secciones de la guía">
          {navigation.map(([index, label, id]) => (
            <a href={`#${id}`} key={id}>
              <span>{index}</span>
              {label}
            </a>
          ))}
        </nav>

        <div className="sg-content">
          <section className="sg-section" id="principios">
            <SectionTitle
              index="01"
              title="Principios"
              copy="Decisiones que deben sentirse en cada nueva pantalla."
            />
            <div className="sg-principles">
              <article>
                <span>01</span>
                <h3>El modelo primero</h3>
                <p>
                  La interfaz acompaña al contenido 3D. El visor y los archivos
                  deben conservar siempre la mayor claridad visual.
                </p>
              </article>
              <article>
                <span>02</span>
                <h3>Denso, no saturado</h3>
                <p>
                  Agrupa información relacionada, limita los adornos y utiliza el
                  espacio para marcar jerarquía.
                </p>
              </article>
              <article>
                <span>03</span>
                <h3>Suave y preciso</h3>
                <p>
                  Bordes tenues, movimientos breves y acentos fríos comunican una
                  herramienta técnica sin volverla distante.
                </p>
              </article>
            </div>
          </section>

          <section className="sg-section" id="color">
            <SectionTitle
              index="02"
              title="Color"
              copy="Usa siempre tokens. Los valores directos se reservan para casos excepcionales."
            />
            <div className="sg-colors">
              {colors.map((color) => (
                <article className="sg-color" key={color.token}>
                  <div className={`sg-color__swatch ${color.className}`} />
                  <div>
                    <strong>{color.name}</strong>
                    <code>{color.token}</code>
                    <span>{color.value}</span>
                  </div>
                </article>
              ))}
            </div>
            <div className="sg-note">
              <span>Uso de acento</span>
              <p>
                Violeta para acciones y foco. Turquesa para estados positivos,
                etiquetas técnicas y detalles de orientación.
              </p>
            </div>
          </section>

          <section className="sg-section" id="tipografia">
            <SectionTitle
              index="03"
              title="Tipografía"
              copy="System UI para lectura rápida; monospace sólo para datos técnicos."
            />
            <div className="sg-type-list">
              <article className="sg-type-row">
                <div>
                  <span>Display / 48</span>
                  <code>700 · 1.05</code>
                </div>
                <p className="sg-type-display">Modelos que cobran vida.</p>
              </article>
              <article className="sg-type-row">
                <div>
                  <span>Heading / 30</span>
                  <code>760 · 1.08</code>
                </div>
                <p className="sg-type-heading">Biblioteca de modelos</p>
              </article>
              <article className="sg-type-row">
                <div>
                  <span>Section / 17</span>
                  <code>700 · 1.3</code>
                </div>
                <p className="sg-type-section">Modelos recientes</p>
              </article>
              <article className="sg-type-row">
                <div>
                  <span>Body / 14</span>
                  <code>400 · 1.55</code>
                </div>
                <p className="sg-type-body">
                  Todos tus archivos GLB, organizados y listos para explorar.
                </p>
              </article>
              <article className="sg-type-row">
                <div>
                  <span>Technical / 11</span>
                  <code>mono · 700</code>
                </div>
                <p className="sg-type-mono">24.8 MB / 26 JUN 2026 / GLB</p>
              </article>
            </div>
          </section>

          <section className="sg-section" id="espaciado">
            <SectionTitle
              index="04"
              title="Espaciado y forma"
              copy="Una escala corta hace que la densidad se mantenga predecible."
            />
            <div className="sg-spacing">
              {spacing.map((item) => (
                <div className="sg-spacing__item" key={item.size}>
                  <div
                    className="sg-spacing__bar"
                    style={{ width: `${Number(item.size) * 2}px` }}
                  />
                  <strong>{item.size}px</strong>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
            <div className="sg-radius">
              <article>
                <span className="sg-radius__shape is-control" />
                <strong>6px</strong>
                <small>Controles</small>
              </article>
              <article>
                <span className="sg-radius__shape is-card" />
                <strong>8px</strong>
                <small>Cards</small>
              </article>
              <article>
                <span className="sg-radius__shape is-soft" />
                <strong>14px</strong>
                <small>Elementos suaves</small>
              </article>
              <article>
                <span className="sg-radius__shape is-pill" />
                <strong>999px</strong>
                <small>Badges</small>
              </article>
            </div>
          </section>

          <section className="sg-section" id="componentes">
            <SectionTitle
              index="05"
              title="Componentes"
              copy="Estados y variantes principales listos para reutilizar."
            />

            <div className="sg-component-group">
              <div className="sg-component-label">
                <span>Botones</span>
                <code>min-height: 42px</code>
              </div>
              <div className="sg-demo sg-demo--actions">
                <button className="sg-button sg-button--primary" type="button">
                  Acción principal
                </button>
                <button className="sg-button sg-button--secondary" type="button">
                  Secundaria
                </button>
                <button className="sg-button sg-button--ghost" type="button">
                  Acción sutil
                </button>
                <button className="sg-button sg-button--danger" type="button">
                  Eliminar
                </button>
                <button className="sg-button sg-button--primary" disabled type="button">
                  Deshabilitada
                </button>
              </div>
            </div>

            <div className="sg-component-group">
              <div className="sg-component-label">
                <span>Campos</span>
                <code>label + control + ayuda</code>
              </div>
              <div className="sg-demo sg-demo--fields">
                <label className="sg-field">
                  <span>Nombre del modelo</span>
                  <input defaultValue="Astronauta.glb" readOnly />
                  <small>Usa un nombre breve y descriptivo.</small>
                </label>
                <label className="sg-field">
                  <span>Categoría</span>
                  <select defaultValue="character">
                    <option value="character">Personaje</option>
                    <option value="product">Producto</option>
                    <option value="scene">Escena</option>
                  </select>
                </label>
                <label className="sg-field is-error">
                  <span>Archivo</span>
                  <input defaultValue="modelo.obj" readOnly />
                  <small>El archivo debe tener formato .glb</small>
                </label>
              </div>
            </div>

            <div className="sg-component-group">
              <div className="sg-component-label">
                <span>Badges</span>
                <code>contenido corto</code>
              </div>
              <div className="sg-demo sg-demo--badges">
                <span className="sg-badge is-accent">GLB</span>
                <span className="sg-badge is-neutral">24.8 MB</span>
                <span className="sg-badge is-success">Listo</span>
                <span className="sg-badge is-danger">Error</span>
              </div>
            </div>

            <div className="sg-component-group">
              <div className="sg-component-label">
                <span>Card de modelo</span>
                <code>preview + nombre + metadata</code>
              </div>
              <div className="sg-demo">
                <article className="sg-model-card">
                  <div className="sg-model-card__visual">
                    <span>01</span>
                    <strong>GLB</strong>
                    <div aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                  <div className="sg-model-card__body">
                    <h3>Astronauta</h3>
                    <span aria-hidden="true">&gt;</span>
                    <p>24.8 MB</p>
                    <time>26 jun 2026</time>
                  </div>
                </article>
              </div>
            </div>
          </section>

          <section className="sg-section" id="estados">
            <SectionTitle
              index="06"
              title="Estados"
              copy="Toda vista debe contemplar carga, vacío, éxito y error."
            />
            <div className="sg-states">
              <article className="sg-state">
                <div className="sg-state__skeleton">
                  <span />
                  <span />
                  <span />
                </div>
                <strong>Cargando</strong>
                <p>Usa skeletons con la forma aproximada del contenido final.</p>
              </article>
              <article className="sg-state">
                <span className="sg-state__icon">GLB</span>
                <strong>Estado vacío</strong>
                <p>Explica qué falta y ofrece una única acción clara.</p>
              </article>
              <article className="sg-state is-error">
                <span className="sg-state__icon">!</span>
                <strong>No se pudo cargar</strong>
                <p>Describe el problema y permite volver a intentar.</p>
              </article>
            </div>
            <div className="sg-feedback">
              <p className="is-success">
                <strong>Modelo subido.</strong> Ya está disponible en tu biblioteca.
              </p>
              <p className="is-error">
                <strong>Error de formato.</strong> Selecciona un archivo GLB válido.
              </p>
            </div>
          </section>

          <section className="sg-section" id="responsive">
            <SectionTitle
              index="07"
              title="Responsive"
              copy="Diseña primero para 320px y añade capacidad, no complejidad."
            />
            <div className="sg-breakpoints">
              <article>
                <span>Base</span>
                <strong>320px+</strong>
                <p>Una columna, controles de 42px y navegación compacta.</p>
              </article>
              <article>
                <span>Small</span>
                <strong>560px+</strong>
                <p>Dos cards por fila y bloques de metadata horizontales.</p>
              </article>
              <article>
                <span>Tablet</span>
                <strong>760px+</strong>
                <p>Mayor respiración, identidad de usuario y layouts divididos.</p>
              </article>
              <article>
                <span>Desktop</span>
                <strong>1020px+</strong>
                <p>Tres o cuatro columnas y visor con proporción panorámica.</p>
              </article>
            </div>
            <div className="sg-rule">
              <code>Mobile-first</code>
              <p>
                Usa <strong>min-width</strong> para ampliar la composición. El
                contenido debe envolver antes de reducir el tamaño del texto.
              </p>
            </div>
          </section>

          <section className="sg-section" id="checklist">
            <SectionTitle
              index="08"
              title="Checklist de entrega"
              copy="Una pantalla nueva está lista cuando cumple estos mínimos."
            />
            <ul className="sg-checklist">
              <li><span>01</span>Usa tokens existentes para color, texto y bordes.</li>
              <li><span>02</span>Funciona desde 320px sin scroll horizontal.</li>
              <li><span>03</span>Contempla carga, vacío, error y éxito.</li>
              <li><span>04</span>Todos los controles operan con teclado.</li>
              <li><span>05</span>El foco visible conserva contraste suficiente.</li>
              <li><span>06</span>Los targets táctiles miden al menos 42px.</li>
              <li><span>07</span>La animación respeta prefers-reduced-motion.</li>
              <li><span>08</span>Lint, TypeScript y build terminan sin errores.</li>
            </ul>
          </section>

          <section className="sg-section" id="producto">
            <SectionTitle
              index="09"
              title="Patrones de producto"
              copy="Reglas añadidas para el catálogo público y el panel editorial."
            />
            <div className="sg-principles">
              <article>
                <span>01</span>
                <h3>Publicación explícita</h3>
                <p>Borrador, publicado y archivado siempre se muestran con texto y color; publicar nunca es una consecuencia implícita de guardar.</p>
              </article>
              <article>
                <span>02</span>
                <h3>Archivos verificables</h3>
                <p>GLB y preview presentan nombre, límites y visor previo. Los reemplazos conservan el archivo anterior hasta guardar el registro.</p>
              </article>
              <article>
                <span>03</span>
                <h3>Panel responsive</h3>
                <p>La navegación cambia de barra móvil a sidebar desde 800 px; tablas pueden desplazarse sin romper el viewport.</p>
              </article>
            </div>
            <div className="sg-note">
              <span>Analítica responsable</span>
              <p>Mostrar totales, tendencias y popularidad sin exponer IP, fingerprint ni identificadores personales innecesarios.</p>
            </div>
          </section>

          <footer className="sg-footer">
            <span className="app-brand__mark">3D</span>
            <div>
              <strong>GLB Studio Design System</strong>
              <p>Una base compartida para experiencias 3D consistentes.</p>
            </div>
            <a href="#top">Volver arriba</a>
          </footer>
        </div>
      </div>
    </main>
  );
}
