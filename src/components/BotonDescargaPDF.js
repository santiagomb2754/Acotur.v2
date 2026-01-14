'use client';
import React from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import ReportePDF from './ReportePDF'; // Asegúrate de que esta ruta sea correcta según tu estructura

const BotonDescargaPDF = ({ historial }) => {
  if (!historial || historial.length === 0) return null;

  return (
    <PDFDownloadLink
      document={<ReportePDF historial={historial} />}
      fileName="informe_votaciones.pdf"
      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm"
    >
      {({ loading }) => (loading ? 'Generando...' : 'Descargar PDF')}
    </PDFDownloadLink>
  );
};

export default BotonDescargaPDF;