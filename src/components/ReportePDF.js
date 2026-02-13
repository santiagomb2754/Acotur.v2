import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 30,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 9, // Letra un poco más pequeña para que quepa todo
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
  },
  voteSection: {
    marginBottom: 25,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 20,
    break: 'avoid', // Intenta no partir la sección entre páginas
  },
  voteTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#111827',
    backgroundColor: '#f3f4f6',
    padding: 5,
  },
  metaData: {
    flexDirection: 'row',
    marginBottom: 10,
    fontSize: 8,
    color: '#555',
    gap: 15,
  },
  // --- TABLAS ---
  table: {
    display: 'table',
    width: '100%', // Ancho total
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 10,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    minHeight: 18, // Altura mínima de fila
    alignItems: 'center',
  },
  tableHeader: {
    backgroundColor: '#eff6ff',
    fontWeight: 'bold',
  },
  tableCol: {
    padding: 4,
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  lastCol: {
    borderRightWidth: 0,
  },
  
  // Anchos Específicos para Resumen
  colRes1: { width: '60%' },
  colRes2: { width: '20%', textAlign: 'center' },
  colRes3: { width: '20%', textAlign: 'right' },

  // Anchos Específicos para Detalle (Deben sumar 100%)
  colDet1: { width: '35%' }, // Nombre
  colDet2: { width: '35%' }, // Empresa
  colDet3: { width: '15%', textAlign: 'center' }, // Voto
  colDet4: { width: '15%', textAlign: 'right' }, // Coef

  textBold: { fontWeight: 'bold' },
  auditTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 5,
    color: '#4b5563',
    textDecoration: 'underline',
  }
});

const ReportePDF = ({ historial }) => {
  const fechaReporte = new Date().toLocaleDateString('es-CO');

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* Encabezado General */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Acta de Votación Acotur</Text>
            <Text style={{fontSize: 8, color: '#666'}}>Informe generado automáticamente</Text>
          </View>
          <Text style={{fontSize: 8}}>{fechaReporte}</Text>
        </View>

        {/* Iteramos sobre cada votación (puede ser 1 o muchas) */}
        {historial.map((item, index) => {
           let maxVal = -1;
           let winner = '';
           Object.entries(item.resultados || {}).forEach(([op, val]) => {
               if(val > maxVal) { maxVal = val; winner = op; }
           });

           return (
            <View key={item.id} style={styles.voteSection} wrap={false}>
              <Text style={styles.voteTitle}>Pregunta {index + 1}: {item.pregunta}</Text>
              
              <View style={styles.metaData}>
                <Text>Quórum Inicio: {parseFloat(item.quorum_inicio || 0).toFixed(2)}%</Text>
                <Text>Quórum Cierre: {parseFloat(item.quorum_fin || 0).toFixed(2)}%</Text>
                <Text>ID: {item.id}</Text>
              </View>

              {/* TABLA RESUMEN */}
              <Text style={{fontSize: 8, marginBottom: 2, fontWeight: 'bold'}}>Resultados Consolidados:</Text>
              <View style={styles.table}>
                <View style={[styles.tableRow, styles.tableHeader]}>
                  <View style={[styles.tableCol, styles.colRes1]}><Text style={styles.textBold}>Opción</Text></View>
                  <View style={[styles.tableCol, styles.colRes2]}><Text style={styles.textBold}>Votos</Text></View>
                  <View style={[styles.tableCol, styles.colRes3, styles.lastCol]}><Text style={styles.textBold}>%</Text></View>
                </View>
                {Object.entries(item.resultados || {}).map(([op, val]) => {
                    const pct = item.total > 0 ? (val / item.total) * 100 : 0;
                    return (
                        <View key={op} style={styles.tableRow}>
                            <View style={[styles.tableCol, styles.colRes1]}>
                                <Text>{op} {op === winner ? '(Ganador)' : ''}</Text>
                            </View>
                            <View style={[styles.tableCol, styles.colRes2]}>
                                <Text>{val.toFixed(2)}</Text>
                            </View>
                            <View style={[styles.tableCol, styles.colRes3, styles.lastCol]}>
                                <Text>{pct.toFixed(2)}%</Text>
                            </View>
                        </View>
                    );
                })}
              </View>

              {/* TABLA DETALLE */}
              <Text style={styles.auditTitle}>Auditoría Individual:</Text>
              <View style={styles.table}>
                 <View style={[styles.tableRow, styles.tableHeader]}>
                    <View style={[styles.tableCol, styles.colDet1]}><Text style={styles.textBold}>Usuario</Text></View>
                    <View style={[styles.tableCol, styles.colDet2]}><Text style={styles.textBold}>Empresa</Text></View>
                    <View style={[styles.tableCol, styles.colDet3]}><Text style={styles.textBold}>Voto</Text></View>
                    <View style={[styles.tableCol, styles.colDet4, styles.lastCol]}><Text style={styles.textBold}>Coef.</Text></View>
                 </View>
                 {item.detalles && item.detalles.map((d, i) => (
                     <View key={i} style={styles.tableRow}>
                        <View style={[styles.tableCol, styles.colDet1]}><Text>{d.nombre || 'Anonimo'}</Text></View>
                        <View style={[styles.tableCol, styles.colDet2]}><Text>{d.nombre_empresa || '-'}</Text></View>
                        <View style={[styles.tableCol, styles.colDet3]}><Text>{d.respuesta}</Text></View>
                        <View style={[styles.tableCol, styles.colDet4, styles.lastCol]}><Text>{parseFloat(d.coeficiente).toFixed(2)}</Text></View>
                     </View>
                 ))}
              </View>
            </View>
           );
        })}
        
        <Text style={{position:'absolute', bottom: 20, left:0, right:0, textAlign:'center', fontSize:8, color:'#999'}}>
            Sistema de Votación Acotur - Página generada el {fechaReporte}
        </Text>
      </Page>
    </Document>
  );
};

export default ReportePDF;