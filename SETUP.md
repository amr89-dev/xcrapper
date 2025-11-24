# 🚀 Guía Rápida de Configuración - XCrapper

## ⚠️ Problema: "No se encontraron selectores"

Si ves este error al usar el flujo automático, es porque **HeadlessX no está configurado**.

## ✅ Solución Rápida (3 pasos)

### 1. Crear archivo de configuración

```bash
cd /Users/amr-dev/Dev/proyectos/xcrapper
cp .env.example .env
```

### 2. Editar el archivo `.env`

Abre el archivo `.env` y configura tus credenciales de HeadlessX:

```env
# HeadlessX Configuration
HEADLESSX_URL=https://tu-instancia.headlessx.com
HEADLESSX_TOKEN=tu_token_aqui

# Server Configuration
PORT=3000
NODE_ENV=development
```

### 3. Reiniciar el servidor

```bash
# Detener el servidor actual (Ctrl+C)
# Luego iniciar de nuevo:
npm start
```

## 🔧 ¿Cómo obtener credenciales de HeadlessX?

### Opción 1: Usar HeadlessX Cloud (Recomendado)

1. Visita [HeadlessX](https://headlessx.com) o tu proveedor de HeadlessX
2. Crea una cuenta o inicia sesión
3. Obtén tu URL de API y token de autenticación
4. Cópialos al archivo `.env`

### Opción 2: Instalar HeadlessX localmente con Docker

```bash
# Clonar HeadlessX
git clone https://github.com/saifyxpro/HeadlessX.git
cd HeadlessX

# Iniciar con Docker
docker-compose up -d

# Tu URL será: http://localhost:3001
# Token: revisa la documentación de HeadlessX
```

Luego en tu `.env`:
```env
HEADLESSX_URL=http://localhost:3001
HEADLESSX_TOKEN=tu_token_local
```

## 🧪 Verificar que funciona

1. Inicia el servidor: `npm start`
2. Abre http://localhost:3000
3. Ingresa una URL de prueba: `https://www.example.com`
4. Selecciona "Flujo Automático"
5. Deberías ver selectores detectados (o un mensaje claro si no hay)

## 📝 Notas

- **Sin HeadlessX configurado**: Solo podrás usar el flujo manual con selectores que ya conozcas
- **Con HeadlessX configurado**: Tendrás acceso completo a ambos flujos (manual y automático)

## 🆘 ¿Aún tienes problemas?

Revisa los logs del servidor para ver errores detallados:

```bash
# Los logs aparecerán en la terminal donde ejecutaste npm start
```

Errores comunes:
- `ECONNREFUSED`: HeadlessX no está ejecutándose
- `401 Unauthorized`: Token inválido
- `404 Not Found`: URL de HeadlessX incorrecta
