import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { COMUNAS } from "@/data/pets";
import { analizarFotoMascota, crearMascota, subirFoto } from "@/api/mascotas";
import LocationPicker from "@/components/map/LocationPicker";
import { useAuth } from "@/context/AuthContext";

export default function ReportForm() {
  const navigate = useNavigate();
  const { user, cargandoSesion } = useAuth();
  const [tab, setTab] = useState("extraviada");
  const [submitted, setSubmitted] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(null);
  const [analizando, setAnalizando] = useState(false);
  const [errorAnalisis, setErrorAnalisis] = useState(null);
  const [resultadoAnalisis, setResultadoAnalisis] = useState(null);

  useEffect(() => {
    /* espera a que termine de preguntarle al bff si hay sesion activa antes
     * de redirigir — si no, redirige de una aunque el usuario si este logueado */
    if (!cargandoSesion && !user) navigate("/login?redirect=/reportar", { replace: true });
  }, [user, cargandoSesion, navigate]);

  const [form, setForm] = useState({
    name: "",
    species: "",
    breed: "",
    color: "",
    pattern: "",
    size: "",
    description: "",
    comuna: "",
    sector: "",
    location: null,
    phone: "",
    consent1: false,
    consent2: false,
  });

  const handlePhoto = (file) => {
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
    setPhotoFile(file);
    setResultadoAnalisis(null);
    setErrorAnalisis(null);
  };

  const handleAnalyzePhoto = async () => {
    if (!photoFile) return;
    setAnalizando(true);
    setErrorAnalisis(null);
    setResultadoAnalisis(null);
    try {
      setResultadoAnalisis(await analizarFotoMascota(photoFile));
    } catch (err) {
      setErrorAnalisis(err.message);
    } finally {
      setAnalizando(false);
    }
  };

  const applySuggestion = (pet) => {
    const color = pet.color?.colores?.[0]?.color;
    setForm((current) => ({
      ...current,
      species: pet.especie,
      color: color || current.color,
    }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) handlePhoto(file);
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) handlePhoto(file);
  };

  const canSubmit =
    form.name && form.species && form.description && form.comuna && form.location && form.consent1 && form.consent2;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const fotografiaUrl = photoFile ? await subirFoto(photoFile) : undefined;
      await crearMascota(form, tab, user.email, fotografiaUrl);
      setSubmitted(true);
    } catch (err) {
      setErrorEnvio(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (!user) return null;

  if (submitted) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl p-10 text-center max-w-md w-full">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="font-black text-2xl text-[var(--color-text)] mb-3">¡Reporte recibido!</h2>
          <p className="text-[var(--color-muted)] mb-6 text-sm leading-relaxed">
            Tu reporte está en revisión antes de publicarse. Te agradecemos por ayudar a reunir a las mascotas con sus familias.
          </p>
          <button
            onClick={() => navigate("/")}
            className="w-full py-4 bg-[var(--color-primary)] text-white font-bold rounded-2xl hover:bg-[var(--color-primary-dark)] transition-colors"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="mb-6">
          <h1 className="font-black text-3xl text-[var(--color-text)] mb-1">Reportar mascota</h1>
          <p className="text-[var(--color-muted)] text-sm">Completa el formulario para publicar un reporte en la comunidad</p>
        </div>

        {/* Tab selector */}
        <div className="bg-white rounded-3xl p-1.5 flex mb-6 shadow-sm">
          {["extraviada", "encontrada"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 rounded-2xl font-bold text-sm transition-all ${
                tab === t
                  ? t === "extraviada"
                    ? "bg-[var(--color-primary)] text-white shadow-md"
                    : "bg-[var(--color-secondary)] text-white shadow-md"
                  : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
              }`}
            >
              {t === "extraviada" ? "🔴 Mascota Extraviada" : "🟢 Mascota Encontrada"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Photo upload */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-[var(--color-text)] mb-4">Foto de la mascota</h2>
            <div
              className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
                dragOver
                  ? "border-[var(--color-primary)] bg-[var(--color-bg)]"
                  : "border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-bg)]/50"
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById("photo-input")?.click()}
            >
              <input
                id="photo-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileInput}
              />
              {photoPreview ? (
                <div className="relative">
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-40 h-40 object-cover rounded-2xl mx-auto shadow-md"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoPreview(null);
                      setPhotoFile(null);
                      setResultadoAnalisis(null);
                      setErrorAnalisis(null);
                    }}
                    className="absolute -top-2 -right-2 w-7 h-7 bg-[var(--color-primary)] text-white rounded-full text-xs font-bold flex items-center justify-center mx-auto"
                    style={{ left: "calc(50% + 52px)" }}
                  >
                    ✕
                  </button>
                  <p className="text-sm text-[var(--color-muted)] mt-3">Haz clic para cambiar la foto</p>
                </div>
              ) : (
                <>
                  <div className="text-4xl mb-3">📸</div>
                  <p className="font-semibold text-[var(--color-text)] text-sm">Arrastra una foto o haz clic para subir</p>
                  <p className="text-xs text-[var(--color-muted)] mt-1">JPG, PNG o WEBP hasta 5 MB</p>
                </>
              )}
            </div>
            <p className="text-xs text-[var(--color-muted)] mt-3">
              Para ayudar al análisis, toma la foto con el teléfono aproximadamente a la altura de tu cuello,
              con buena luz y procurando que la mascota salga completa.
            </p>
            {photoFile && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleAnalyzePhoto();
                }}
                disabled={analizando}
                className="mt-4 w-full py-3 rounded-2xl border-2 border-[var(--color-primary)] text-[var(--color-primary)] font-bold text-sm hover:bg-[var(--color-bg)] disabled:opacity-50"
              >
                {analizando ? "Analizando foto..." : "Analizar foto"}
              </button>
            )}
            {errorAnalisis && (
              <p role="alert" className="text-sm text-[var(--color-primary)] font-semibold mt-3">
                {errorAnalisis}
              </p>
            )}
            {resultadoAnalisis && (
              <div className="mt-4 rounded-2xl bg-[var(--color-bg)] p-4">
                <p className="text-sm font-bold text-[var(--color-text)]">
                  {resultadoAnalisis.mascotas?.length
                    ? "La IA encontró estas sugerencias:"
                    : "No se detectó una mascota con suficiente confianza. Puedes completar el formulario manualmente."}
                </p>
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  Son sugerencias: revisa los datos. La IA no identifica raza ni tamaño físico.
                </p>
                {resultadoAnalisis.mascotas?.map((pet) => (
                  <div key={pet.id} className="flex items-center justify-between gap-3 mt-3">
                    <p className="text-sm text-[var(--color-text)]">
                      {pet.especie === "perro" ? "Perro" : "Gato"}
                      {pet.color?.colores?.[0]?.color
                        ? ` · color estimado: ${pet.color.colores[0].color}`
                        : ""}
                      {` · ${Math.round(pet.score_deteccion * 100)}%`}
                    </p>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        applySuggestion(pet);
                      }}
                      className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[var(--color-primary)]"
                    >
                      Usar sugerencia
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Basic info */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-[var(--color-text)] mb-4">Información básica</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                  Nombre <span className="text-[var(--color-primary)]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="¿Cómo se llama?"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
                />
              </div>

              {/* Species */}
              <div>
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                  Especie <span className="text-[var(--color-primary)]">*</span>
                </label>
                <div className="flex gap-3">
                  {[
                    { value: "perro", icon: "🐕", label: "Perro" },
                    { value: "gato", icon: "🐈", label: "Gato" },
                    { value: "otro", icon: "🐇", label: "Otro" },
                  ].map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setForm({ ...form, species: s.value })}
                      className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl border-2 font-semibold text-sm transition-all ${
                        form.species === s.value
                          ? "border-[var(--color-primary)] bg-[var(--color-bg)] text-[var(--color-primary)]"
                          : "border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-primary)]/50"
                      }`}
                    >
                      <span className="text-xl">{s.icon}</span>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">Raza</label>
                  <input
                    type="text"
                    placeholder="Labrador, Mestizo..."
                    value={form.breed}
                    onChange={(e) => setForm({ ...form, breed: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">Color</label>
                  <input
                    type="text"
                    placeholder="Negro, Marrón..."
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">Patrón</label>
                  <input
                    type="text"
                    placeholder="Sólido, Atigrado..."
                    value={form.pattern}
                    onChange={(e) => setForm({ ...form, pattern: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">Tamaño</label>
                  <select
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] bg-white"
                  >
                    <option value="">Seleccionar</option>
                    <option value="pequeño">Pequeño</option>
                    <option value="mediano">Mediano</option>
                    <option value="grande">Grande</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                  Descripción <span className="text-[var(--color-primary)]">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe señas particulares (no incluyas datos de contacto aquí)"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors resize-none"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-[var(--color-text)] mb-4">Ubicación</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                  Comuna <span className="text-[var(--color-primary)]">*</span>
                </label>
                <select
                  required
                  value={form.comuna}
                  onChange={(e) => setForm({ ...form, comuna: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] bg-white"
                >
                  <option value="">Selecciona tu comuna</option>
                  {COMUNAS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">Sector / Barrio</label>
                <input
                  type="text"
                  placeholder="Ej: Recreo, Centro, Cerro Alegre..."
                  value={form.sector}
                  onChange={(e) => setForm({ ...form, sector: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
                />
              </div>

              {/* Selector de ubicación (clic en el mapa) */}
              <LocationPicker
                value={form.location}
                onChange={(location) => setForm({ ...form, location })}
              />
              {!form.location && (
                <p className="text-xs text-[var(--color-primary)] font-semibold">La ubicación en el mapa es obligatoria.</p>
              )}
              <div className="flex items-center gap-2 bg-[var(--color-bg)] rounded-2xl p-3">
                <span className="text-[var(--color-primary)]">🔒</span>
                <p className="text-xs text-[var(--color-muted)]">La ubicación pública se muestra de forma aproximada para proteger tu privacidad.</p>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-[var(--color-text)] mb-4">Contacto</h2>
            <div>
              <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                Teléfono <span className="text-[var(--color-muted)] font-normal">(opcional · privado)</span>
              </label>
              <input
                type="tel"
                placeholder="+56 9 1234 5678"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
              />
              <p className="text-xs text-[var(--color-muted)] mt-1.5">Tu número no se muestra públicamente. Solo se envía cuando alguien te contacta.</p>
            </div>
          </div>

          {/* Consents */}
          <div className="bg-white rounded-3xl p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-[var(--color-text)] mb-2">Consentimientos</h2>
            {[
              { key: "consent1", text: "Confirmo que la información ingresada es verídica y que soy el dueño/a o quien encontró a esta mascota." },
              { key: "consent2", text: "Acepto los Términos de uso y la Política de privacidad de Sanos y Salvos, y consiento el uso de los datos para la búsqueda comunitaria." },
            ].map((c) => (
              <label key={c.key} className="flex items-start gap-3 cursor-pointer group">
                <div className="relative mt-0.5">
                  <input
                    type="checkbox"
                    checked={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: e.target.checked })}
                    className="sr-only"
                  />
                  <div
                    className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-colors ${
                      form[c.key]
                        ? "bg-[var(--color-primary)] border-[var(--color-primary)]"
                        : "border-[var(--color-border)] group-hover:border-[var(--color-primary)]"
                    }`}
                  >
                    {form[c.key] && (
                      <span className="text-white text-xs">✓</span>
                    )}
                  </div>
                </div>
                <span className="text-sm text-[var(--color-muted)] leading-relaxed">{c.text}</span>
              </label>
            ))}
          </div>

          {/* Submit */}
          {errorEnvio && (
            <p className="text-sm text-[var(--color-primary)] font-semibold text-center">{errorEnvio}</p>
          )}
          <button
            type="submit"
            disabled={!canSubmit || enviando}
            className="w-full py-4 font-black rounded-2xl transition-all text-base shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              backgroundColor: tab === "extraviada" ? "var(--color-primary)" : "var(--color-secondary)",
              color: "white",
              boxShadow: canSubmit
                ? `0 8px 24px ${tab === "extraviada" ? "var(--color-primary)" : "var(--color-secondary)"}40`
                : "none",
            }}
          >
            {enviando ? "Publicando..." : "Publicar reporte"}
          </button>
        </form>
      </div>
    </div>
  );
}
