# Frontend Santa Emma

Frontend del sistema web interno para **Masas y Empanadas Santa Emma**.

## Stack

- React
- TypeScript
- Vite
- React Router
- CSS propio
- Vitest y Testing Library

## Instalacion

```bash
npm install
```

Crear `.env` desde `.env.example`:

```txt
VITE_API_URL=http://localhost:3000
```

Levantar en desarrollo:

```bash
npm run dev
```

## Scripts

```txt
npm run dev      Levanta Vite en desarrollo
npm run test     Ejecuta pruebas automaticas frontend
npm run lint     Ejecuta ESLint
npm run build    Compila TypeScript y genera build de produccion
npm run preview  Previsualiza el build
```

## Credenciales de prueba

```txt
admin@santaemma.cl / admin123
trabajador@santaemma.cl / trabajador123
```

## Documentacion

- Plan frontend: `docs/frontend-plan.md`
- Guia de pruebas y JMeter: `docs/evaluation-3-testing.md`
- Manual API backend: `../backend/docs/api-manual-tests.md`
- Guia de despliegue: `../docs/deployment-guide.md`

## Validacion antes de entregar

```bash
npm run test
npm run lint
npm run build
```
