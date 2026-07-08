# Integración N8N + Telegram → FinanzasApp

## Resumen del flujo

```
Telegram (tú escribes) → N8N → Webhook Backend → MySQL finanzas_db → Respuesta en Telegram
```

---

## PASO 1 — Crear el bot de Telegram

1. Abre Telegram y busca **@BotFather**
2. Escribe `/newbot`
3. Dale un nombre: por ejemplo `FinanzasBot`
4. Dale un username: por ejemplo `mifinanzas_bot`
5. BotFather te entrega un **TOKEN** como:
   ```
   7123456789:AAHxyz-abcdef1234567890
   ```
6. Guarda ese token, lo necesitas en N8N.

---

## PASO 2 — Instalar y abrir N8N

Si no tienes N8N instalado:
```bash
npm install -g n8n
n8n start
```
Luego abre: http://localhost:5678

---

## PASO 3 — Crear el workflow en N8N

### Crear nuevo workflow → "FinanzasBot Telegram"

---

### Nodo 1: Telegram Trigger

| Campo | Valor |
|-------|-------|
| Credential | Crear nueva → pegar el TOKEN de BotFather |
| Updates | Message |

---

### Nodo 2: Code (parsear mensaje)

Agrega un nodo **Code** después del Trigger con este código:

```javascript
const msg = $input.first().json.message;
const text = msg?.text || '';
const from = msg?.from?.username || msg?.from?.first_name || 'usuario';
const chatId = msg?.chat?.id;

return [{
  json: {
    message: text,
    telegram_user: from,
    chat_id: chatId
  }
}];
```

---

### Nodo 3: HTTP Request (llamar al webhook del backend)

| Campo | Valor |
|-------|-------|
| Method | POST |
| URL | `http://localhost:3001/api/webhook/telegram` |
| Authentication | None (usamos header manual) |
| Headers | `x-webhook-token` = `finanzas_n8n_secret_2024` |
| Body Type | JSON |
| Body | `{ "message": "{{ $json.message }}", "telegram_user": "{{ $json.telegram_user }}" }` |

> **Nota:** Si N8N corre en Docker, cambia `localhost` por `host.docker.internal`.

---

### Nodo 4: Telegram (responder al usuario)

| Campo | Valor |
|-------|-------|
| Resource | Message |
| Operation | Send Message |
| Chat ID | `{{ $('Code').item.json.chat_id }}` |
| Text | `{{ $json.reply }}` |
| Parse Mode | Markdown |

---

### Conectar los nodos

```
[Telegram Trigger] → [Code] → [HTTP Request] → [Telegram Send]
```

Activa el workflow con el toggle **Active**.

---

## PASO 4 — Iniciar el backend de FinanzasApp

```bash
# 1. Crear base de datos (solo la primera vez)
cd backend/database
setup_db.bat

# 2. Instalar dependencias (solo la primera vez)
cd ../backend
npm install

# 3. Iniciar servidor
npm run dev
```

El backend corre en: http://localhost:3001

---

## PASO 5 — Probar desde Telegram

Escríbele a tu bot:

```
ingreso 5000 Salario
```
```
gasto 120 Alimentación mercado del barrio
```
```
egreso 850 Vivienda alquiler enero
```
```
pago 45 Transporte gasolina
```

El bot responderá algo como:
```
📈 Ingreso registrado

💰 Monto: $5,000
📂 Categoría: Salario
📝 Detalle: Ingreso vía Telegram - @tuuser
🏦 Cuenta: Cuenta Corriente Principal
📅 Fecha: 2026-03-21
🔖 ID: #9
```

---

## Formatos de mensaje soportados

| Mensaje | Tipo | Resultado |
|---------|------|-----------|
| `ingreso 5000` | income | $5000, categoría: Otros |
| `ingreso 5000 Salario` | income | $5000, categoría: Salario |
| `ingreso 5000 Salario pago quincenal` | income | $5000, Salario, descripción: pago quincenal |
| `egreso 1500 Alquiler` | expense | $1500, Alquiler |
| `gasto 200 Comida restaurante` | expense | $200, Comida, descripción: restaurante |
| `pago 45 Transporte gasolina` | expense | $45, Transporte, descripción: gasolina |

---

## Endpoints del webhook (para N8N avanzado)

| Método | URL | Descripción |
|--------|-----|-------------|
| `POST` | `/api/webhook/telegram` | Registrar ingreso/egreso |
| `GET` | `/api/webhook/status` | Verificar conexión y stats |
| `GET` | `/api/webhook/accounts` | Listar cuentas disponibles |

### Body estructurado (alternativa al mensaje libre):
```json
{
  "type": "income",
  "amount": 5000,
  "category": "Salario",
  "description": "Pago quincenal",
  "account_id": 1,
  "telegram_user": "juan"
}
```

---

## Seleccionar cuenta desde Telegram (flujo avanzado)

Si quieres elegir la cuenta desde Telegram, agrega un nodo **IF** en N8N que detecte si el mensaje empieza con `/cuenta` y luego use el endpoint `/api/webhook/accounts` para listar las opciones.

Ejemplo de mensaje:
```
ingreso 5000 Salario cuenta:2
```

Puedes extender el parser en `backend/routes/webhook.js` para detectar el parámetro `cuenta:N`.

---

## Seguridad

- El token `finanzas_n8n_secret_2024` está en `backend/.env` como `WEBHOOK_SECRET`
- Cámbialo por un valor único y secreto
- Nunca compartas el token públicamente
- El webhook solo acepta `income` y `expense` (no `transfer`)

---

## Verificar que funciona

Abre en el navegador:
```
http://localhost:3001/api/webhook/status
```
Debe responder:
```json
{
  "success": true,
  "status": "ok",
  "database": "connected",
  "stats": { "active_accounts": 4, "total_transactions": 8 }
}
```

---

## Ver las transacciones en la web

Abre el frontend:
```
http://localhost:5173/transacciones
```
Todas las transacciones registradas desde Telegram aparecen ahí con la nota "Fuente: Bot Telegram".
