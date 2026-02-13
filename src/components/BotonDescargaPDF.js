'use client';
import React from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import ReportePDF from './ReportePDF';

const BotonDescargaPDF = ({ historial, label = "Descargar PDF" }) => {
  if (!historial || historial.length === 0) return null;

  // Si es un solo ítem, usamos su pregunta como nombre de archivo, si son varios, un nombre genérico
  const fileName = historial.length === 1 
      ? `Acta_Votacion_${historial[0].id}.pdf` 
      : `Informe_Completo_Asamblea.pdf`;

  return (
    <PDFDownloadLink
      document={<ReportePDF historial={historial} />}
      fileName={fileName}
      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm transition-colors whitespace-nowrap"
    >
      {({ loading }) => (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            {loading ? 'Generando...' : label}
          </>
      )}
    </PDFDownloadLink>
  );
};

export default BotonDescargaPDF;