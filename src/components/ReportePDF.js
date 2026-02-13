import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

// --- ESTILOS MEJORADOS PARA EVITAR SUPERPOSICIÓN ---
const styles = StyleSheet.create({
  page: {
    paddingTop: 80, // Espacio reservado para el Header Fijo
    paddingBottom: 40,
    paddingHorizontal: 30,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#333',
  },
  // Header Fijo que se repite en todas las páginas
  headerContainer: {
    position: 'absolute',
    top: 30,
    left: 30,
    right: 30,
    height: 40,
    borderBottomWidth: 2,
    borderBottomColor: '#1e3a8a', // Azul oscuro
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingBottom: 5,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
  },
  headerSub: {
    fontSize: 8,
    color: '#666',
  },
  
  // --- BLOQUE DE VOTACIÓN ---
  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 11,
    fontWeight: 'bold',
    backgroundColor: '#f3f4f6',
    padding: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#1e3a8a',
  },
  metaDataContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 15,
    gap: 20,
    fontSize: 8,
    color: '#555',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 5,
  },
  
  // --- TABLAS (Diseño limpio con bordes) ---
  table: {
    display: 'table',
    width: '100%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 20,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    minHeight: 16,
    alignItems: 'center',
  },
  tableHeader: {
    backgroundColor: '#eff6ff', // Azul muy claro
    fontWeight: 'bold',
    color: '#1e3a8a',
  },
  cell: {
    padding: 4,
    fontSize: 8,
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  lastCell: {
    borderRightWidth: 0,
  },
  
  // Anchos para Resumen
  wResOpt: { width: '60%' },
  wResVal: { width: '20%', textAlign: 'center' },
  wResPct: { width: '20%', textAlign: 'right' },

  // Anchos para Auditoría (Nombres largos)
  wAudUser: { width: '30%' },
  wAudEmp: { width: '35%' },
  wAudVoto: { width: '20%', textAlign: 'center' },
  wAudCoef: { width: '15%', textAlign: 'right' },

  // Utilidades
  bold: { fontWeight: 'bold' },
  textRight: { textAlign: 'right' },
  textCenter: { textAlign: 'center' },
  
  // Footer
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 7,
    color: '#9ca3af',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 5,
  }
});

const ReportePDF = ({ historial }) => {
  const fechaReporte = new Date().toLocaleDateString('es-CO', { 
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' 
  });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* HEADER FIJO (Se repite en cada página automáticamente) */}
        <View style={styles.headerContainer} fixed>
            <View>
                <Text style={styles.headerTitle}>Informe Oficial de Votación</Text>
                <Text style={styles.headerSub}>Asamblea General ACOTUR</Text>
            </View>
            <View>
                <Text style={styles.headerSub}>{fechaReporte}</Text>
            </View>
        </View>

        {/* CONTENIDO PRINCIPAL */}
        {historial.map((item, index) => {
           // Calcular ganador para marcarlo en negrita
           let maxVal = -1;
           let winner = '';
           if(item.resultados) {
               Object.entries(item.resultados).forEach(([op, val]) => {
                   if(val > maxVal) { maxVal = val; winner = op; }
               });
           }

           return (
            <View key={item.id}>
              {/* Título de la Pregunta */}
              <Text style={styles.sectionTitle}>
                 {index + 1}. {item.pregunta}
              </Text>
              
              {/* Metadatos (Quórum) */}
              <View style={styles.metaDataContainer}>
                 <Text>ID Votación: #{item.id}</Text>
                 <Text>Quórum Inicio: {parseFloat(item.quorum_inicio || 0).toFixed(2)}%</Text>
                 <Text>Quórum Cierre: {parseFloat(item.quorum_fin || 0).toFixed(2)}%</Text>
              </View>

              {/* 1. TABLA CONSOLIDADO (Nunca se rompe, wrap={false}) */}
              <View wrap={false}>
                  <Text style={{fontSize:9, marginBottom:4, fontWeight:'bold'}}>Resultados Consolidados:</Text>
                  <View style={styles.table}>
                      {/* Header */}
                      <View style={[styles.tableRow, styles.tableHeader]}>
                          <Text style={[styles.cell, styles.wResOpt, styles.bold]}>Opción</Text>
                          <Text style={[styles.cell, styles.wResVal, styles.bold]}>Votos (Coef)</Text>
                          <Text style={[styles.cell, styles.wResPct, styles.bold, styles.lastCell]}>% Total</Text>
                      </View>
                      {/* Filas */}
                      {Object.entries(item.resultados || {}).map(([op, val]) => {
                          const pct = item.total > 0 ? (val / item.total) * 100 : 0;
                          const isWinner = op === winner && item.total > 0;
                          return (
                              <View key={op} style={styles.tableRow}>
                                  <Text style={[styles.cell, styles.wResOpt, isWinner ? styles.bold : {}]}>
                                      {op} {isWinner ? '(Ganador)' : ''}
                                  </Text>
                                  <Text style={[styles.cell, styles.wResVal]}>{val.toFixed(2)}</Text>
                                  <Text style={[styles.cell, styles.wResPct, styles.lastCell]}>{pct.toFixed(2)}%</Text>
                              </View>
                          );
                      })}
                      {/* Total */}
                      <View style={[styles.tableRow, {backgroundColor: '#f9fafb'}]}>
                          <Text style={[styles.cell, styles.wResOpt, styles.textRight, styles.bold]}>TOTAL REGISTRADO</Text>
                          <Text style={[styles.cell, styles.wResVal, styles.bold]}>{item.total.toFixed(2)}</Text>
                          <Text style={[styles.cell, styles.wResPct, styles.bold, styles.lastCell]}>100%</Text>
                      </View>
                  </View>
              </View>

              {/* 2. TABLA AUDITORÍA (Esta sí puede romperse entre páginas) */}
              {item.detalles && item.detalles.length > 0 && (
                  <View>
                      <Text style={{fontSize:9, marginBottom:4, fontWeight:'bold', marginTop: 10}}>Auditoría Individual de Votos:</Text>
                      <View style={styles.table}>
                          {/* Header Auditoría */}
                          <View style={[styles.tableRow, styles.tableHeader]}>
                              <Text style={[styles.cell, styles.wAudUser, styles.bold]}>Usuario / Representante</Text>
                              <Text style={[styles.cell, styles.wAudEmp, styles.bold]}>Empresa</Text>
                              <Text style={[styles.cell, styles.wAudVoto, styles.bold]}>Voto</Text>
                              <Text style={[styles.cell, styles.wAudCoef, styles.bold, styles.lastCell]}>Coef.</Text>
                          </View>
                          {/* Filas Auditoría */}
                          {item.detalles.map((d, i) => (
                              <View key={i} style={styles.tableRow}>
                                  <Text style={[styles.cell, styles.wAudUser]}>{d.nombre || 'Anonimo'}</Text>
                                  <Text style={[styles.cell, styles.wAudEmp]}>{d.nombre_empresa || '-'}</Text>
                                  <Text style={[styles.cell, styles.wAudVoto]}>{d.respuesta}</Text>
                                  <Text style={[styles.cell, styles.wAudCoef, styles.lastCell]}>{parseFloat(d.coeficiente).toFixed(2)}</Text>
                              </View>
                          ))}
                      </View>
                  </View>
              )}
              
              {/* Separador final de pregunta */}
              <View style={{ marginBottom: 20 }}></View>
            </View>
           );
        })}

        {/* Footer con paginación */}
        <Text style={styles.footer} fixed render={({ pageNumber, totalPages }) => (
            `Página ${pageNumber} de ${totalPages} - Sistema de Votaciones Acotur`
        )} />
        
      </Page>
    </Document>
  );
};

export default ReportePDF;