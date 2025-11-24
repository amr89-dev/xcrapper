# XCrapper - Web Scraper con Interfaz Gráfica

Un scraper web moderno con interfaz gráfica que utiliza [HeadlessX](https://github.com/saifyxpro/HeadlessX) para extraer datos de sitios web de forma inteligente y eficiente.

## 🚀 Características

- **Interfaz gráfica moderna**: Interfaz web intuitiva y responsive
- **Análisis inteligente**: Detecta automáticamente elementos extraíbles (títulos, precios, imágenes, etc.)
- **Selección flexible**: Permite seleccionar qué elementos extraer de cada página
- **Múltiples formatos de exportación**: JSON, CSV, Excel
- **Anti-detección**: Utiliza HeadlessX para evadir sistemas anti-bot
- **Simulación humana**: Comportamiento natural para evitar bloqueos

## 📋 Requisitos Previos

1. **Node.js** (versión 16 o superior)
2. **HeadlessX** configurado y ejecutándose
   - Puedes usar una instancia propia o un servicio hosted
   - Necesitarás la URL y token de autenticación

## 🛠️ Instalación

1. **Clona o descarga el proyecto**

   ```bash
   cd xcrapper
   ```

2. **Instala las dependencias**

   ```bash
   npm install
   ```

3. **Configura las variables de entorno**

   ```bash
   cp .env.example .env
   ```

   Edita el archivo `.env` con tu configuración de HeadlessX:

   ```env
   HEADLESSX_URL=https://tu-subdominio.tudominio.com
   HEADLESSX_TOKEN=TU_TOKEN_DE_AUTENTICACION
   PORT=3000
   NODE_ENV=development
   ```

4. **Inicia la aplicación**

   ```bash
   npm start
   ```

5. **Abre tu navegador**
   Ve a `http://localhost:3000`

## 🎯 Cómo Usar

### Paso 1: Analizar URL

1. Ingresa la URL del sitio web que quieres scrapear
2. Haz clic en "Analizar"
3. La aplicación detectará automáticamente elementos extraíbles

### Paso 2: Seleccionar Elementos

1. Revisa las categorías de elementos encontrados:

   - **Títulos**: H1, H2, títulos de productos
   - **Precios**: Elementos con precios o costos
   - **Imágenes**: Imágenes de productos o contenido
   - **Enlaces**: Links relevantes
   - **Descripciones**: Textos descriptivos
   - **Marcas**: Información de marcas
   - **Calificaciones**: Ratings o puntuaciones
   - **Otros**: Elementos personalizados

2. Para cada categoría:

   - Selecciona el elemento específico del dropdown
   - Asigna un nombre descriptivo al campo
   - Configura el número máximo de elementos a extraer

3. Haz clic en "Extraer Datos"

### Paso 3: Exportar Resultados

1. Revisa los datos extraídos en la tabla
2. Selecciona el formato de exportación (JSON, CSV, Excel)
3. Haz clic en "Exportar" para descargar los datos

## 🔧 Configuración de HeadlessX

### Opción 1: Usar un servicio hosted

Puedes usar servicios como:

- HeadlessX Cloud
- Tu propia instancia en VPS/Cloud

### Opción 2: Instalar HeadlessX localmente

```bash
# Clona HeadlessX
git clone https://github.com/saifyxpro/HeadlessX.git
cd HeadlessX

# Instala dependencias
npm install

# Configura y ejecuta
npm start
```

## 📊 API Endpoints

La aplicación expone los siguientes endpoints:

- `GET /api/health` - Estado de la aplicación
- `POST /api/analyze` - Analizar una URL
- `POST /api/scrape` - Extraer datos seleccionados
- `POST /api/export` - Exportar datos en diferentes formatos

## 🎨 Personalización

### Modificar selectores

Puedes personalizar los selectores CSS en `server.js`:

```javascript
const selectors = {
  titles: ["h1", "h2", ".title", ".product-title"],
  prices: [".price", ".cost", '[class*="price"]'],
  // ... más selectores
};
```

### Agregar nuevas categorías

1. Añade la categoría en `server.js`
2. Actualiza los iconos y colores en `app.js`
3. Modifica la interfaz según sea necesario

## 🚨 Consideraciones Importantes

### Uso Responsable

- Respeta los términos de servicio de los sitios web
- No sobrecargues los servidores con demasiadas solicitudes
- Considera implementar delays entre solicitudes

### Limitaciones

- Algunos sitios pueden tener protecciones anti-scraping avanzadas
- JavaScript dinámico complejo puede requerir configuración adicional
- El rendimiento depende de la configuración de HeadlessX

### Aspectos Legales

- Verifica que el scraping sea legal en tu jurisdicción
- Respeta los archivos robots.txt
- Considera contactar a los propietarios del sitio para acceso API

## 🔍 Solución de Problemas

### Error: "HeadlessX API Error"

- Verifica que HeadlessX esté ejecutándose
- Confirma la URL y token en el archivo `.env`
- Revisa los logs de HeadlessX

### No se detectan elementos

- La página puede usar JavaScript para cargar contenido
- Ajusta el timeout en la configuración
- Verifica que los selectores CSS sean correctos

### Datos incompletos

- Aumenta el timeout de espera
- Verifica que los elementos estén visibles en la página
- Considera usar selectores más específicos

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 🆘 Soporte

Si encuentras problemas o tienes preguntas:

1. Revisa la documentación de [HeadlessX](https://github.com/saifyxpro/HeadlessX)
2. Abre un issue en este repositorio
3. Verifica los logs del servidor para más detalles

## 🙏 Agradecimientos

- [HeadlessX](https://github.com/saifyxpro/HeadlessX) por la plataforma de automatización
- [Tailwind CSS](https://tailwindcss.com/) por el framework de estilos
- [Lucide](https://lucide.dev/) por los iconos
