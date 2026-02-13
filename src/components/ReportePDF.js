import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

// Estilos optimizados para manejo de grandes volúmenes de datos
const styles = StyleSheet.create({
  page: {
    padding: 30,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#333',
    flexDirection: 'column',
  },
  header: {
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
    paddingBottom: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
  },
  subTitle: {
    fontSize: 9,
    color: '#666',
  },
  // Bloque de una votación
  voteBlock: {
    marginBottom: 20,
    break: 'avoid', // Intenta no romper el título de la tabla
  },
  voteTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#000',
    backgroundColor: '#f3f4f6',
    padding: 4,
  },
  metaData: {
    fontSize: 8,
    marginBottom: 8,
    color: '#555',
    flexDirection: 'row',
    gap: 10,
  },
  
  // --- ESTILOS DE TABLA ---
  tableContainer: {
    marginTop: 5,
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e5e7eb',
  },
  headerRow: {
    backgroundColor: '#eff6ff',
    borderBottomWidth: 1,
    borderBottomColor: '#bfdbfe',
    minHeight: 16,
  },
  cell: {
    paddingLeft: 4,
    paddingRight: 4,
    paddingTop: 2,
    paddingBottom: 2,
    fontSize: 8,
  },
  cellHeader: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#1e3a8a',
  },
  
  // Anchos para TABLA RESUMEN (Total 100%)
  wResOption: { width: '60%' },
  wResVotes: { width: '20%', textAlign: 'center' },
  wResPerc: { width: '20%', textAlign: 'right' },

  // Anchos para TABLA AUDITORÍA (Total 100%)
  // Ajustados para dar espacio a nombres largos
  wAudUser: { width: '30%' },
  wAudComp: { width: '40%' }, // Más espacio para la empresa
  wAudVote: { width: '15%', textAlign: 'center' },
  wAudCoef: { width: '15%', textAlign: 'right' },

  // Utilidades
  bold: { fontWeight: 'bold' },
  zebra: { backgroundColor: '#f9fafb' },
  
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 8,
    color: '#9ca3af',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 5,
  }
});

const ReportePDF = ({ historial }) => {
  const fechaReporte = new Date().toLocaleDateString('es-CO');

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* ENCABEZADO (Se repite en cada página si es necesario, gracias a fixed) */}
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>Acta Oficial de Votación</Text>
            <Text style={styles.subTitle}>Asamblea General ACOTUR</Text>
          </View>
          <View>
             <Text style={styles.subTitle}>Generado: {fechaReporte}</Text>
          </View>
        </View>

        {/* CONTENIDO */}
        {historial.map((item, index) => {
           let maxVal = -1;
           let winner = '';
           if (item.resultados) {
               Object.entries(item.resultados).forEach(([op, val]) => {
                   if(val > maxVal) { maxVal = val; winner = op; }
               });
           }

           return (
            <View key={item.id} wrap={false}> 
              {/* wrap={false} intenta mantener el título junto con al menos una parte de la tabla */}
              
              <Text style={styles.voteTitle}>
                {index + 1}. {item.pregunta}
              </Text>
              
              <View style={styles.metaData}>
                <Text>ID: {item.id}</Text>
                <Text>|</Text>
                <Text>Quórum Inicio: {parseFloat(item.quorum_inicio || 0).toFixed(2)}%</Text>
                <Text>|</Text>
                <Text>Quórum Cierre: {parseFloat(item.quorum_fin || 0).toFixed(2)}%</Text>
              </View>

              {/* 1. TABLA RESUMEN */}
              <Text style={{fontSize:9, fontWeight:'bold', marginTop:5}}>Consolidado:</Text>
              <View style={styles.tableContainer}>
                {/* Header Resumen */}
                <View style={[styles.row, styles.headerRow]}>
                    <Text style={[styles.cell, styles.cellHeader, styles.wResOption]}>Opción</Text>
                    <Text style={[styles.cell, styles.cellHeader, styles.wResVotes]}>Votos</Text>
                    <Text style={[styles.cell, styles.cellHeader, styles.wResPerc]}>%</Text>
                </View>
                {/* Filas Resumen */}
                {Object.entries(item.resultados || {}).map(([op, val]) => {
                    const pct = item.total > 0 ? (val / item.total) * 100 : 0;
                    return (
                        <View key={op} style={styles.row}>
                            <Text style={[styles.cell, styles.wResOption]}>
                                {op} {op === winner ? '(Ganador)' : ''}
                            </Text>
                            <Text style={[styles.cell, styles.wResVotes]}>{val.toFixed(2)}</Text>
                            <Text style={[styles.cell, styles.wResPerc]}>{pct.toFixed(2)}%</Text>
                        </View>
                    );
                })}
              </View>

              {/* 2. TABLA AUDITORÍA (LISTA LARGA) */}
              <Text style={{fontSize:9, fontWeight:'bold', marginTop:5}}>Auditoría Individual:</Text>
              
              {/* Esta tabla NO tiene View contenedor para permitir que las filas fluyan entre páginas */}
              {/* Header Auditoría (fixed para que se repita si la tabla salta de página) */}
              <View style={[styles.row, styles.headerRow]}>
                  <Text style={[styles.cell, styles.cellHeader, styles.wAudUser]}>Usuario</Text>
                  <Text style={[styles.cell, styles.cellHeader, styles.wAudComp]}>Empresa</Text>
                  <Text style={[styles.cell, styles.cellHeader, styles.wAudVote]}>Voto</Text>
                  <Text style={[styles.cell, styles.cellHeader, styles.wAudCoef]}>Coef.</Text>
              </View>

              {item.detalles && item.detalles.map((d, i) => (
                  <View key={i} style={[styles.row, i % 2 !== 0 ? styles.zebra : {}]}>
                      <Text style={[styles.cell, styles.wAudUser]}>{d.nombre || 'Anonimo'}</Text>
                      <Text style={[styles.cell, styles.wAudComp]}>{d.nombre_empresa || '-'}</Text>
                      <Text style={[styles.cell, styles.wAudVote]}>{d.respuesta}</Text>
                      <Text style={[styles.cell, styles.wAudCoef]}>{parseFloat(d.coeficiente).toFixed(2)}</Text>
                  </View>
              ))}
              
              {/* Espacio final entre preguntas */}
              <View style={{height: 20}}></View>
            </View>
           );
        })}

        <Text style={styles.footer} fixed render={({ pageNumber, totalPages }) => (
          `Página ${pageNumber} de ${totalPages} - Sistema de Votaciones Acotur`
        )} />
      </Page>
    </Document>
  );
};

export default ReportePDF;