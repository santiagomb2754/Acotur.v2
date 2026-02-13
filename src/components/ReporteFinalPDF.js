import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Helvetica', fontSize: 10, color: '#333' },
  header: {
    marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#2563EB', paddingBottom: 10,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'
  },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e3a8a', textTransform: 'uppercase' },
  sectionTitle: { 
      fontSize: 12, fontWeight: 'bold', marginTop: 15, marginBottom: 5, 
      color: '#1e3a8a', backgroundColor: '#eff6ff', padding: 5 
  },
  
  // Stats
  statsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statBox: { width: '30%', backgroundColor: '#f3f4f6', padding: 8, borderRadius: 4 },
  statLabel: { fontSize: 8, color: '#666', textTransform: 'uppercase' },
  statValue: { fontSize: 12, fontWeight: 'bold', color: '#111' },

  // Tabla
  table: { display: 'table', width: '100%', marginBottom: 10 },
  tableRow: { 
    flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', minHeight: 18, alignItems: 'center',
    borderLeftWidth: 1, borderLeftColor: '#e5e7eb', borderRightWidth: 1, borderRightColor: '#e5e7eb'
  },
  tableHeader: { 
      backgroundColor: '#e5e7eb', fontWeight: 'bold', borderTopWidth: 1, borderTopColor: '#e5e7eb' 
  },
  tableCol: { padding: 4, borderRightWidth: 1, borderRightColor: '#e5e7eb' },
  lastCol: { borderRightWidth: 0 },

  // Columnas
  wEmp: { width: '35%' },
  wUser: { width: '25%' },
  wMode: { width: '15%', textAlign: 'center' },
  wTime: { width: '12%', textAlign: 'center', fontSize: 9 }, 
  wTimeEnd: { width: '13%', textAlign: 'center', fontSize: 9 }, 

  // Columnas Ausentes
  wEmpAus: { width: '50%' },
  wUserAus: { width: '50%' },

  footer: { position: 'absolute', bottom: 20, left: 30, right: 30, textAlign: 'center', fontSize: 8, color: '#999', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10 }
});

const ReporteFinalPDF = ({ data, stats }) => {
  const fecha = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
  const hora = new Date().toLocaleTimeString('es-CO');

  // FILTRADO ESTRICTO DE LISTAS PARA TABLAS SEPARADAS
  const presenciales = data.filter(u => u.clasificacion_final === 'Presencial');
  const virtuales = data.filter(u => u.clasificacion_final === 'Virtual');
  const ausentes = data.filter(u => u.clasificacion_final === 'Ausente');

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>Informe Final de Asamblea</Text>
            <Text style={{fontSize: 9, color: '#666'}}>Control de Tiempos y Asistencia</Text>
          </View>
          <View style={{alignItems: 'flex-end'}}>
             <Text>{fecha}</Text>
             <Text style={{fontSize: 9}}>{hora}</Text>
          </View>
        </View>

        {/* Resumen Ejecutivo */}
        <Text style={styles.sectionTitle}>Resumen Ejecutivo</Text>
        <View style={styles.statsContainer}>
            <View style={styles.statBox}><Text style={styles.statLabel}>Quórum Base</Text><Text style={styles.statValue}>{stats.quorum_base_configurado}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>Coeficiente Presente</Text><Text style={styles.statValue}>{stats.total_coeficiente_presente}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>% Asistencia</Text><Text style={{...styles.statValue, color: '#2563EB'}}>{stats.porcentaje_asistencia}%</Text></View>
            
            <View style={styles.statBox}><Text style={styles.statLabel}>Total Presentes</Text><Text style={styles.statValue}>{stats.total_presentes_fisicos}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>Presenciales</Text><Text style={styles.statValue}>{stats.presencial}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>Virtuales / Remotos</Text><Text style={styles.statValue}>{stats.virtual}</Text></View>
        </View>

        {/* TABLA 1: ASISTENTES PRESENCIALES */}
        <Text style={styles.sectionTitle}>Asistentes Presenciales ({presenciales.length})</Text>
        <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]} fixed>
                <View style={[styles.tableCol, styles.wEmp]}><Text>Empresa</Text></View>
                <View style={[styles.tableCol, styles.wUser]}><Text>Usuario</Text></View>
                <View style={[styles.tableCol, styles.wTime]}><Text>Inicio</Text></View>
                <View style={[styles.tableCol, styles.wTimeEnd, styles.lastCol]}><Text>Cierre</Text></View>
            </View>
            {presenciales.length > 0 ? presenciales.map((u, i) => (
                <View key={i} style={styles.tableRow} wrap={false}>
                    <View style={[styles.tableCol, styles.wEmp]}><Text>{u.empresa}</Text></View>
                    <View style={[styles.tableCol, styles.wUser]}><Text>{u.usuario}</Text></View>
                    <View style={[styles.tableCol, styles.wTime]}><Text>{u.hora_inicio}</Text></View>
                    <View style={[styles.tableCol, styles.wTimeEnd, styles.lastCol]}><Text>{u.hora_fin}</Text></View>
                </View>
            )) : <View style={styles.tableRow}><Text style={{padding:4, color:'#999'}}>Ninguno</Text></View>}
        </View>

        {/* TABLA 2: ASISTENTES VIRTUALES */}
        <Text style={styles.sectionTitle}>Asistentes Virtuales ({virtuales.length})</Text>
        <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]} fixed>
                <View style={[styles.tableCol, styles.wEmp]}><Text>Empresa</Text></View>
                <View style={[styles.tableCol, styles.wUser]}><Text>Usuario</Text></View>
                <View style={[styles.tableCol, styles.wTime]}><Text>Inicio</Text></View>
                <View style={[styles.tableCol, styles.wTimeEnd, styles.lastCol]}><Text>Cierre</Text></View>
            </View>
            {virtuales.length > 0 ? virtuales.map((u, i) => (
                <View key={i} style={styles.tableRow} wrap={false}>
                    <View style={[styles.tableCol, styles.wEmp]}><Text>{u.empresa}</Text></View>
                    <View style={[styles.tableCol, styles.wUser]}><Text>{u.usuario}</Text></View>
                    <View style={[styles.tableCol, styles.wTime]}><Text>{u.hora_inicio}</Text></View>
                    <View style={[styles.tableCol, styles.wTimeEnd, styles.lastCol]}><Text>{u.hora_fin}</Text></View>
                </View>
            )) : <View style={styles.tableRow}><Text style={{padding:4, color:'#999'}}>Ninguno</Text></View>}
        </View>

        {/* TABLA 3: AUSENTES */}
        <Text style={styles.sectionTitle}>Usuarios Ausentes ({ausentes.length})</Text>
        <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]} fixed>
                <View style={[styles.tableCol, styles.wEmpAus]}><Text>Empresa</Text></View>
                <View style={[styles.tableCol, styles.wUserAus, styles.lastCol]}><Text>Usuario Registrado</Text></View>
            </View>
            {ausentes.map((u, i) => (
                <View key={i} style={styles.tableRow} wrap={false}>
                    <View style={[styles.tableCol, styles.wEmpAus]}><Text>{u.empresa}</Text></View>
                    <View style={[styles.tableCol, styles.wUserAus, styles.lastCol]}><Text>{u.usuario}</Text></View>
                </View>
            ))}
        </View>

        <Text style={styles.footer} fixed render={({ pageNumber, totalPages }) => (
          `Página ${pageNumber} de ${totalPages} - Sistema de Votación Acotur - Informe oficial de cierre.`
        )} />
      </Page>
    </Document>
  );
};

export default ReporteFinalPDF;