'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const BotonDescargaPlanchas = dynamic(() => import('@/components/BotonDescargaPlanchas'), { ssr: false });

export default function ReportePlanchasPage() {
  const [votaciones, setVotaciones] = useState([]);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    fetch('/api/historial')
      .then(res => res.json())
      .then(data => {
          // Filtrar solo las votaciones de tipo 'planchas'
          if (Array.isArray(data)) {
              const planchasOnly = data.filter(v => v.tipo === 'planchas');
              setVotaciones(planchasOnly);
              // Seleccionar la más reciente por defecto
              if (planchasOnly.length > 0) {
                  setSelectedId(planchasOnly[0].id.toString());
              }
          }
      })
      .catch(err => console.error(err));
  }, []);

  const selectedData = votaciones.find(v => v.id.toString() === selectedId);

  // Colores profesionales para los gráficos
  const colors = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#6366F1', '#14B8A6'];

  // Generar cadena para el gráfico de torta (Conic Gradient CSS)
  let pieGradient = '';
  let cumulativePct = 0;
  if (selectedData && selectedData.planchas_data && selectedData.total > 0) {
      const stops = Object.entries(selectedData.planchas_data).map(([op, data], index) => {
          const votos = selectedData.resultados[op] || 0;
          const pct = (votos / selectedData.total) * 100;
          const start = cumulativePct;
          cumulativePct += pct;
          const color = colors[index % colors.length];
          return `${color} ${start}% ${cumulativePct}%`;
      });
      pieGradient = `conic-gradient(${stops.join(', ')})`;
  }

  // Encontrar ganador(es)
  let maxCargos = -1;
  let ganadores = [];
  if (selectedData && selectedData.planchas_data) {
      Object.entries(selectedData.planchas_data).forEach(([op, data]) => {
          if (data.total_cargos > maxCargos) {
              maxCargos = data.total_cargos;
              ganadores = [op];
          } else if (data.total_cargos === maxCargos) {
              ganadores.push(op);
          }
      });
  }

  if (votaciones.length === 0) {
      return (
          <div className="flex flex-col items-center justify-center h-[70vh] text-center">
              <span className="text-6xl mb-4">📭</span>
              <h2 className="text-2xl font-bold text-gray-700">Sin Datos</h2>
              <p className="text-gray-500">No se han registrado votaciones por cociente electoral (Planchas).</p>
          </div>
      );
  }

  if (!selectedData) return <p className="p-8 text-gray-500">Cargando reporte...</p>;

  // Calcular máximo de votos para escalar el gráfico de barras
  const maxVotos = Math.max(...Object.values(selectedData.resultados).map(v => Number(v) || 0));

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
        
        {/* HEADER CONTROLS */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="w-full md:w-2/3">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Seleccionar Votación</label>
                <select 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 bg-gray-50 text-gray-800 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                >
                    {votaciones.map(v => (
                        <option key={v.id} value={v.id}>ID: #{v.id} - {v.pregunta} ({new Date(v.fecha).toLocaleDateString()})</option>
                    ))}
                </select>
            </div>
            <div className="shrink-0 w-full md:w-auto mt-4 md:mt-0">
                <BotonDescargaPlanchas item={selectedData} />
            </div>
        </div>

        {/* DASHBOARD GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* KPI 1 */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-center relative overflow-hidden">
                <div className="absolute -right-4 -top-4 opacity-5 text-7xl">🗳️</div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total Votos</p>
                <p className="text-4xl font-bold text-gray-800">{selectedData.total.toFixed(2)}</p>
            </div>
            {/* KPI 2 */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-center relative overflow-hidden">
                <div className="absolute -right-4 -top-4 opacity-5 text-7xl">👥</div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Cargos a Proveer</p>
                <p className="text-4xl font-bold text-blue-600">{selectedData.cargos}</p>
            </div>
            {/* KPI 3 */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-center relative overflow-hidden">
                <div className="absolute -right-4 -top-4 opacity-5 text-7xl">➗</div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Cociente Electoral</p>
                <p className="text-4xl font-bold text-indigo-600">{selectedData.cociente?.toFixed(2)}</p>
            </div>
            {/* KPI 4 */}
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-6 rounded-xl shadow-md text-white flex flex-col justify-center relative overflow-hidden">
                <p className="text-xs font-bold text-green-100 uppercase tracking-widest mb-1">Ganador (Más Cargos)</p>
                <p className="text-xl md:text-2xl font-bold leading-tight line-clamp-2">
                    {ganadores.join(' y ')}
                </p>
            </div>
        </div>

        {/* CHARTS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* BAR CHART */}
            <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-6">Comparativa de Votos vs Cargos</h3>
                <div className="space-y-6">
                    {Object.entries(selectedData.planchas_data).map(([op, data], index) => {
                        const votos = selectedData.resultados[op] || 0;
                        const widthPct = maxVotos > 0 ? (votos / maxVotos) * 100 : 0;
                        const color = colors[index % colors.length];
                        
                        return (
                            <div key={op} className="relative">
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="font-bold text-gray-800">{op}</span>
                                    <span className="font-bold text-gray-600">
                                        <span className="bg-gray-100 px-2 py-0.5 rounded text-xs mr-2">{votos.toFixed(2)} votos</span>
                                        <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs">{data.total_cargos} cargos</span>
                                    </span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-4">
                                    <div 
                                        className="h-4 rounded-full transition-all duration-1000 ease-out"
                                        style={{ width: `${widthPct}%`, backgroundColor: color }}
                                    ></div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* PIE CHART */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col items-center">
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-6 w-full text-left">Distribución Votos</h3>
                
                {selectedData.total > 0 ? (
                    <div className="relative w-48 h-48 rounded-full shadow-inner mb-6" style={{ background: pieGradient }}>
                        {/* Hueco para hacerlo Dona (Opcional) */}
                        <div className="absolute inset-0 m-auto w-24 h-24 bg-white rounded-full flex items-center justify-center shadow">
                            <span className="font-bold text-gray-400 text-sm">100%</span>
                        </div>
                    </div>
                ) : (
                    <div className="w-48 h-48 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-6">Sin Datos</div>
                )}

                {/* Leyenda */}
                <div className="w-full space-y-2">
                    {Object.keys(selectedData.planchas_data).map((op, index) => {
                        const votos = selectedData.resultados[op] || 0;
                        const pct = selectedData.total > 0 ? ((votos / selectedData.total) * 100).toFixed(1) : 0;
                        return (
                            <div key={op} className="flex items-center text-xs text-gray-600">
                                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: colors[index % colors.length] }}></span>
                                <span className="truncate flex-1" title={op}>{op}</span>
                                <span className="font-bold">{pct}%</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

        {/* DETAILED TABLE */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4">Desglose Matemático (Mayores Restos)</h3>
            <table className="w-full text-sm text-left">
                <thead className="bg-blue-50 text-blue-900 uppercase font-bold text-xs">
                    <tr>
                        <th className="px-4 py-3 border-b rounded-tl-lg">Plancha</th>
                        <th className="px-4 py-3 border-b text-center">Votos (Coef)</th>
                        <th className="px-4 py-3 border-b text-center">Cargos Directos</th>
                        <th className="px-4 py-3 border-b text-center">Residuo</th>
                        <th className="px-4 py-3 border-b text-center">Cargos Extra (Resto)</th>
                        <th className="px-4 py-3 border-b text-center bg-blue-100 rounded-tr-lg">Total Asignados</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {Object.entries(selectedData.planchas_data).map(([op, pData], idx) => {
                        const votos = selectedData.resultados[op] || 0;
                        return (
                            <tr key={op} className="hover:bg-gray-50 transition">
                                <td className="px-4 py-3 font-bold text-gray-800 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }}></span>
                                    {op}
                                </td>
                                <td className="px-4 py-3 text-center font-mono text-gray-600">{votos.toFixed(2)}</td>
                                <td className="px-4 py-3 text-center text-gray-600">{pData.directos}</td>
                                <td className="px-4 py-3 text-center font-mono text-gray-500">{pData.residuo.toFixed(4)}</td>
                                <td className="px-4 py-3 text-center text-indigo-600 font-bold">+{pData.restos}</td>
                                <td className="px-4 py-3 text-center font-bold text-green-700 bg-green-50 text-lg">{pData.total_cargos}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>

    </div>
  );
}