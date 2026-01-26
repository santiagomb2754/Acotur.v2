import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

// Estilos "CSS" para el PDF
const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#333',
  },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
  },
  date: {
    fontSize: 10,
    color: '#6b7280',
  },
  summary: {
    marginBottom: 30,
    padding: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 4,
  },
  voteSection: {
    marginBottom: 30, // Un poco más de espacio entre votaciones
    break: 'avoid', 
  },
  voteTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#111827',
  },
  metaData: {
    flexDirection: 'row',
    marginBottom: 8,
    fontSize: 9,
    color: '#555',
  },
  metaItem: {
    marginRight: 15,
  },
  // --- ESTILOS DE TABLAS ---
  table: {
    display: 'table',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRightWidth: 0,
    borderBottomWidth: 0,
    marginBottom: 10,
  },
  tableRow: {
    margin: 'auto',
    flexDirection: 'row',
  },
  tableHeader: {
    backgroundColor: '#eff6ff',
    fontWeight: 'bold',
  },
  tableCol: {
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderColor: '#e5e7eb',
    padding: 6,
  },
  
  // Columnas Tabla Resumen
  colRespuesta: { width: '50%' },
  colVotos: { width: '25%', textAlign: 'center' },
  colPorc: { width: '25%', textAlign: 'right' },

  // --- NUEVAS COLUMNAS PARA EL DETALLE INDIVIDUAL ---
  colDetalleUsuario: { width: '30%', fontSize: 8 },
  colDetalleEmpresa: { width: '30%', fontSize: 8 },
  colDetalleVoto: { width: '25%', fontSize: 8, textAlign: 'center' },
  colDetalleCoef: { width: '15%', fontSize: 8, textAlign: 'right' },

  textBold: { fontWeight: 'bold' },
  winnerRow: { backgroundColor: '#ecfdf5' },
  
  // Separador de secciones dentro de la misma votación
  divider: {
    marginTop: 10,
    marginBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  auditTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 10,
    marginBottom: 5,
    textTransform: 'uppercase',
  },

  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
  }
});

const ReportePDF = ({ historial }) => {
  const fechaReporte = new Date().toLocaleDateString('es-CO', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* Encabezado */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Informe de Votaciones</Text>
            <Text style={{fontSize: 10, color: '#666', marginTop: 4}}>Resultados Oficiales y Auditoría</Text>
          </View>
          <View>
            <Text style={styles.date}>{fechaReporte}</Text>
          </View>
        </View>

        {/* Resumen */}
        <View style={styles.summary}>
          <Text style={{fontWeight: 'bold'}}>Resumen General</Text>
          <Text>Total de Decisiones Tomadas: {historial.length}</Text>
        </View>

        {/* Listado de Votaciones */}
        {historial.map((item, index) => {
           // Calcular ganador
           let maxVal = -1;
           let winner = '';
           Object.entries(item.resultados).forEach(([op, val]) => {
               if(val > maxVal) { maxVal = val; winner = op; }
           });

           return (
            <View key={item.id} style={styles.voteSection} wrap={false}>
              <Text style={styles.voteTitle}>{index + 1}. {item.pregunta}</Text>
              
              <View style={styles.metaData}>
                <Text style={styles.metaItem}>Quórum Inicio: {parseFloat(item.quorum_inicio || 0).toFixed(2)}%</Text>
                <Text style={styles.metaItem}>|</Text>
                <Text style={styles.metaItem}>Quórum Cierre: {parseFloat(item.quorum_fin || 0).toFixed(2)}%</Text>
                <Text style={styles.metaItem}>|</Text>
                <Text style={styles.metaItem}>ID: #{item.id}</Text>
              </View>

              {/* === TABLA 1: RESUMEN DE RESULTADOS === */}
              <Text style={styles.auditTitle}>Resultados Consolidados</Text>
              <View style={styles.table}>
                <View style={[styles.tableRow, styles.tableHeader]}>
                  <View style={[styles.tableCol, styles.colRespuesta]}>
                    <Text style={styles.textBold}>Respuesta</Text>
                  </View>
                  <View style={[styles.tableCol, styles.colVotos]}>
                    <Text style={styles.textBold}>Votos (Coef)</Text>
                  </View>
                  <View style={[styles.tableCol, styles.colPorc]}>
                    <Text style={styles.textBold}>% Total</Text>
                  </View>
                </View>

                {Object.entries(item.resultados).map(([opcion, valor]) => {
                   const porcentaje = item.total > 0 ? (valor / item.total) * 100 : 0;
                   const isWinner = opcion === winner && item.total > 0;
                   return (
                    <View key={opcion} style={[styles.tableRow, isWinner ? styles.winnerRow : {}]}>
                      <View style={[styles.tableCol, styles.colRespuesta]}>
                        <Text style={{fontFamily: isWinner ? 'Helvetica-Bold' : 'Helvetica'}}>
                          {opcion} {isWinner ? '(Ganador)' : ''}
                        </Text>
                      </View>
                      <View style={[styles.tableCol, styles.colVotos]}>
                        <Text>{valor.toFixed(2)}</Text>
                      </View>
                      <View style={[styles.tableCol, styles.colPorc]}>
                        <Text>{porcentaje.toFixed(2)}%</Text>
                      </View>
                    </View>
                   );
                })}

                 <View style={[styles.tableRow, {backgroundColor: '#f9fafb'}]}>
                    <View style={[styles.tableCol, styles.colRespuesta]}>
                      <Text style={{fontWeight: 'bold', textAlign: 'right', paddingRight: 5}}>TOTAL</Text>
                    </View>
                    <View style={[styles.tableCol, styles.colVotos]}>
                      <Text style={{fontWeight: 'bold'}}>{item.total.toFixed(2)}</Text>
                    </View>
                    <View style={[styles.tableCol, styles.colPorc]}>
                      <Text style={{fontWeight: 'bold'}}>100%</Text>
                    </View>
                  </View>
              </View>

              {/* === TABLA 2: DETALLE INDIVIDUAL (AUDITORÍA) === */}
              {item.detalles && item.detalles.length > 0 && (
                <View>
                   <Text style={styles.auditTitle}>Auditoría de Votos (Detalle Individual)</Text>
                   <View style={styles.table}>
                      {/* Cabecera Detalle */}
                      <View style={[styles.tableRow, { backgroundColor: '#f3f4f6' }]}>
                          <View style={[styles.tableCol, styles.colDetalleUsuario]}>
                              <Text style={{fontWeight: 'bold', fontSize: 8}}>Usuario / Representante</Text>
                          </View>
                          <View style={[styles.tableCol, styles.colDetalleEmpresa]}>
                              <Text style={{fontWeight: 'bold', fontSize: 8}}>Empresa</Text>
                          </View>
                          <View style={[styles.tableCol, styles.colDetalleVoto]}>
                              <Text style={{fontWeight: 'bold', fontSize: 8}}>Voto Emitido</Text>
                          </View>
                          <View style={[styles.tableCol, styles.colDetalleCoef]}>
                              <Text style={{fontWeight: 'bold', fontSize: 8}}>Coef.</Text>
                          </View>
                      </View>

                      {/* Filas Detalle */}
                      {item.detalles.map((voto, idx) => (
                        <View key={idx} style={styles.tableRow}>
                            <View style={[styles.tableCol, styles.colDetalleUsuario]}>
                                <Text>{voto.nombre || 'Anonimo'}</Text>
                            </View>
                            <View style={[styles.tableCol, styles.colDetalleEmpresa]}>
                                <Text>{voto.nombre_empresa || '-'}</Text>
                            </View>
                            <View style={[styles.tableCol, styles.colDetalleVoto]}>
                                <Text>{voto.respuesta}</Text>
                            </View>
                            <View style={[styles.tableCol, styles.colDetalleCoef]}>
                                <Text>{parseFloat(voto.coeficiente).toFixed(3)}</Text>
                            </View>
                        </View>
                      ))}
                   </View>
                </View>
              )}
            </View>
           );
        })}

        <Text style={styles.footer} render={({ pageNumber, totalPages }) => (
          `Página ${pageNumber} de ${totalPages} - Sistema de Votaciones Acotur`
        )} fixed />
      </Page>
    </Document>
  );
};

export default ReportePDF;