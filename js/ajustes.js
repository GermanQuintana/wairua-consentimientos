// Datos de la clínica que se reutilizan en todos los consentimientos.
// En modo demo se guardan en este navegador (localStorage).
// Con Supabase activo se guardan en la tabla `clinicas` (ver api.js).

const CLAVE = 'wc.clinica.v1';

export const CLINICA_VACIA = {
  nombre: '',
  razonSocial: '',
  cif: '',
  direccion: '',
  telefono: '',
  email: '',
  web: '',
  logo: '',            // data URL (PNG/JPEG, máx. 600 px de ancho)
  pieLegal: '',        // texto de protección de datos del centro
  antelacionDias: 2,   // días mínimos de antelación recomendados para enviar el documento
  avisoAsistencia: false, // pie opcional «preparado con asistencia informática»
  veterinarios: [],    // [{ id, nombre, colegiado, colegio }]
};

export function cargarClinica() {
  try {
    const raw = localStorage.getItem(CLAVE);
    return raw ? { ...CLINICA_VACIA, ...JSON.parse(raw) } : { ...CLINICA_VACIA };
  } catch {
    return { ...CLINICA_VACIA };
  }
}

export function guardarClinica(c) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(c));
    return true;
  } catch {
    return false; // almacenamiento lleno o bloqueado (p. ej. logo demasiado grande)
  }
}

/** Reduce el logo a 600 px de ancho y lo devuelve como data URL. */
export function leerLogo(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('El logo tiene que ser una imagen (PNG, JPG o SVG).'));
    const lector = new FileReader();
    lector.onerror = () => reject(new Error('No se ha podido leer el archivo.'));
    lector.onload = () => {
      if (file.type === 'image/svg+xml') return resolve(lector.result);
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, 600 / img.width);
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * escala);
        cv.height = Math.round(img.height * escala);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9));
      };
      img.onerror = () => reject(new Error('La imagen está dañada o no es compatible.'));
      img.src = lector.result;
    };
    lector.readAsDataURL(file);
  });
}

export const nuevoId = () => Math.random().toString(36).slice(2, 10);
