# Changelog - FinanzasApp

## [1.0.0] - 2026-03-11

### Agregado

#### Backend
- API REST completa con Express.js y MySQL2
- 8 módulos de rutas: accounts, transactions, loans, investments, savings, budget, reports, calculators
- Schema MySQL con 7 tablas y datos de ejemplo
- Cálculo automático de PMT al crear préstamos
- Generación de tabla de amortización completa
- Cálculo de ROI por inversión y portafolio total
- Actualización automática de balances al registrar transacciones
- 6 calculadoras financieras sin dependencias externas:
  - Préstamo con tabla de amortización
  - Interés compuesto con aportes periódicos
  - Proyección de inversión ajustada por inflación
  - Meta de ahorro con tiempo estimado
  - Ajuste por inflación
  - ROI con CAGR

#### Frontend
- Dashboard con resumen financiero y 4 gráficas (Recharts)
- Módulo de cuentas bancarias con CRUD completo
- Módulo de transacciones con filtros avanzados (tipo, cuenta, fecha, búsqueda)
- Módulo de préstamos con tabla de amortización y registro de pagos
- Módulo de inversiones con portafolio y gráfica de distribución
- Módulo de presupuesto mensual con comparativa vs real
- Módulo de metas de ahorro con aportes y barras de progreso
- Reportes con AreaChart, BarChart y PieChart de 12 meses
- Calculadoras con fallback local (funcionan sin backend)
- Sistema de diseño completo con Tailwind CSS
- Sidebar de navegación con secciones

#### Infraestructura
- Proxy Vite para desarrollo (sin CORS en dev)
- Script de instalación `setup.bat` para Windows
- Tests unitarios de calculadoras (sin dependencias)
- Tests de integración de API completos
- README con instrucciones detalladas
