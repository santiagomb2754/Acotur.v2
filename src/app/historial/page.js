'use client';
import { useEffect, useState } from 'react';
// Importamos la librería del PDF y nuestro componente nuevo
import { PDFDownloadLink } from '@react-pdf/renderer';
import ReportePDF from '@/components/ReportePDF';

export default function HistorialPage() {
  const [historial, setHistorial] = useState([]);
  const [isClient, setIsClient] = useState(false); // Para controlar renderizado cliente

  useEffect(() => {
    // 1. Cargar datos
    fetch('/api/historial')
      .then(res => res.json())
      .then(data => setHistorial(data.reverse())); 
    
    // 2. Indicar que estamos en el cliente (para habilitar el botón PDF)
    setIsClient(true);
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('es-CO', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      
      {/* Título Principal y Botón PDF */}
      <div className="flex flex-col md:flex-row items-center justify-between border-b pb-4 mt-6 gap-4">
        <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-800">📜 Historial de Decisiones</h1>
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
                {historial.length}
            </span>
        </div>

        {/* BOTÓN DE DESCARGA (Solo se muestra si hay datos y estamos en cliente) */}
        {isClient && historial.length > 0 && (
          <PDFDownloadLink
            document={<ReportePDF historial={historial} />}
            fileName="informe_votaciones.pdf"
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-all text-sm"
          >
            {({ loading }) => (
              <>
                {loading ? 'Generando...' : (
                    <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Descargar Informe PDF
                    </>
                )}
              </>
            )}
          </PDFDownloadLink>
        )}
      </div>

      {/* ... Resto del código de renderizado (sin cambios) ... */}
      {historial.length === 0 ? (
        <div className="bg-white p-16 rounded-xl shadow-sm border border-gray-200 text-center">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-gray-500 text-lg">No hay registros de votaciones anteriores.</p>
        </div>
      ) : null}
          
      {historial.map(item => {
        let maxVal = -1;
        let winner = '';
        Object.entries(item.resultados).forEach(([op, val]) => {
            if(val > maxVal) { maxVal = val; winner = op; }
        });

        return (
          <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
            <div className="bg-gray-50 p-6 border-b border-gray-200">
               <h3 className="text-xl font-bold text-gray-800 mb-3">{item.pregunta}</h3>
               <div className="flex flex-wrap justify-between items-end gap-4">
                 <div className="text-xs text-gray-500 space-y-1">
                    <div className="flex items-center gap-2">
                       <span>🗓️ Inicio: <b>{formatDate(item.fecha)}</b></span>
                    </div>
                    {item.fecha_cierre && (
                       <div className="flex items-center gap-2 text-red-500">
                          <span>🏁 Cierre: <b>{formatDate(item.fecha_cierre)}</b></span>
                       </div>
                    )}
                 </div>
                 <div className="flex gap-3">
                    <div className="text-center px-3 py-1 bg-white rounded border border-gray-200 shadow-sm">
                        <span className="block text-[10px] text-gray-400 font-bold uppercase">Q. Inicio</span>
                        <span className="font-mono font-bold text-blue-600">{parseFloat(item.quorum_inicio || 0).toFixed(2)}%</span>
                    </div>
                    <div className="text-center px-3 py-1 bg-white rounded border border-gray-200 shadow-sm">
                        <span className="block text-[10px] text-gray-400 font-bold uppercase">Q. Final</span>
                        <span className="font-mono font-bold text-gray-700">{parseFloat(item.quorum_fin || 0).toFixed(2)}%</span>
                    </div>
                 </div>
               </div>
            </div>
            
            <div className="p-2">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-3 font-bold w-1/2">Respuesta</th>
                            <th className="px-6 py-3 font-bold text-center">Votos recibidos (Coef)</th>
                            <th className="px-6 py-3 font-bold text-right">% Sobre Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Object.entries(item.resultados).map(([opcion, valor]) => {
                            const porcentaje = item.total > 0 ? (valor / item.total) * 100 : 0;
                            const isWinner = opcion === winner && item.total > 0;
                            return (
                                <tr key={opcion} className="bg-white border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 align-middle">
                                        <div className="flex items-center gap-2 font-medium text-gray-900 mb-1">
                                            {opcion}
                                            {isWinner && <span className="text-[10px] bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full border border-yellow-200">👑 Ganador</span>}
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1 border border-gray-300">
                                            <div className={`h-2.5 rounded-full ${isWinner ? 'bg-green-500' : 'bg-gray-400'}`} style={{ width: `${porcentaje}%` }}></div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center font-mono text-gray-700 font-bold">{valor.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-right font-mono text-gray-700">{porcentaje.toFixed(2)}%</td>
                                </tr>
                            );
                        })}
                        <tr className="bg-gray-50 font-bold text-gray-900">
                            <td className="px-6 py-3 text-right">Total</td>
                            <td className="px-6 py-3 text-center">{item.total.toFixed(2)}</td>
                            <td className="px-6 py-3 text-right">100.00%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div className="bg-gray-50 px-4 py-2 text-[10px] text-gray-400 text-right border-t">ID Votación: #{item.id}</div>
          </div>
        )
      })}
    </div>
  );
}