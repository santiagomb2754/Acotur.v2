import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Helvetica', fontSize: 10, color: '#333' },
  header: {
    marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#2563EB', paddingBottom: 10,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'
  },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e3a8a', textTransform: 'uppercase' },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', marginTop: 15, marginBottom: 5, color: '#1e3a8a', backgroundColor: '#eff6ff', padding: 5 },
  
  // Stats Grid
  statsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statBox: { width: '30%', backgroundColor: '#f3f4f6', padding: 8, borderRadius: 4 },
  statLabel: { fontSize: 8, color: '#666', textTransform: 'uppercase' },
  statValue: { fontSize: 12, fontWeight: 'bold', color: '#111' },

  // Tabla
  // Quitamos bordes externos para evitar cortes feos al paginar
  table: { display: 'table', width: '100%', marginBottom: 10 }, 
  
  tableRow: { 
    flexDirection: 'row', 
    borderBottomWidth: 1, 
    borderBottomColor: '#e5e7eb', 
    minHeight: 18, 
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#e5e7eb',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb'
  },
  
  // El encabezado tendrá borde superior para cerrar la caja visualmente
  tableHeader: { 
    backgroundColor: '#e5e7eb', 
    fontWeight: 'bold',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb'
  },
  
  tableCol: { padding: 4, borderRightWidth: 1, borderRightColor: '#e5e7eb' },
  lastCol: { borderRightWidth: 0 },

  // Columnas Ajustadas
  wEmp: { width: '30%' },
  wUser: { width: '20%' },
  wMode: { width: '10%', textAlign: 'center' },
  wStatus: { width: '10%', textAlign: 'center' },
  wTime: { width: '15%', textAlign: 'center', fontSize: 9 }, // Inicio
  wTimeEnd: { width: '15%', textAlign: 'center', fontSize: 9 }, // Fin

  footer: { position: 'absolute', bottom: 20, left: 30, right: 30, textAlign: 'center', fontSize: 8, color: '#999', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10 }
});

const ReporteFinalPDF = ({ data, stats }) => {
  const fecha = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
  const hora = new Date().toLocaleTimeString('es-CO');

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* Encabezado del Documento */}
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>Informe Final de Asamblea</Text>
            <Text style={{fontSize: 9, color: '#666'}}>Control de Tiempos y Asistencia (Excluye Admins)</Text>
          </View>
          <View style={{alignItems: 'flex-end'}}>
             <Text>{fecha}</Text>
             <Text style={{fontSize: 9}}>{hora}</Text>
          </View>
        </View>

        {/* Resumen Ejecutivo */}
        <Text style={styles.sectionTitle}>Resumen Ejecutivo</Text>
        <View style={styles.statsContainer}>
            <View style={styles.statBox}><Text style={styles.statLabel}>Quórum Base (Config)</Text><Text style={styles.statValue}>{stats.quorum_base_configurado}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>Coeficiente Presente</Text><Text style={styles.statValue}>{stats.total_coeficiente_presente}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>% Asistencia Final</Text><Text style={{...styles.statValue, color: '#2563EB'}}>{stats.porcentaje_asistencia}%</Text></View>
            
            <View style={styles.statBox}><Text style={styles.statLabel}>Usuarios Hábiles</Text><Text style={styles.statValue}>{stats.total_usuarios_habiles}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>Asistentes (Logins)</Text><Text style={styles.statValue}>{stats.total_presentes_fisicos}</Text></View>
            <View style={styles.statBox}><Text style={styles.statLabel}>Modo: Virtual / Pres.</Text><Text style={styles.statValue}>{stats.virtual} / {stats.presencial}</Text></View>
        </View>

        {/* Listado Detallado */}
        <Text style={styles.sectionTitle}>Registro de Conexión y Tiempos</Text>
        
        <View style={styles.table}>
            {/* ENCABEZADO DE TABLA (FIXED PARA QUE SE REPITA EN CADA HOJA) */}
            <View style={[styles.tableRow, styles.tableHeader]} fixed>
                <View style={[styles.tableCol, styles.wEmp]}><Text>Empresa</Text></View>
                <View style={[styles.tableCol, styles.wUser]}><Text>Usuario</Text></View>
                <View style={[styles.tableCol, styles.wMode]}><Text>Modo</Text></View>
                <View style={[styles.tableCol, styles.wStatus]}><Text>Estado</Text></View>
                <View style={[styles.tableCol, styles.wTime]}><Text>Hora Inicio</Text></View>
                <View style={[styles.tableCol, styles.wTimeEnd, styles.lastCol]}><Text>Hora Cierre</Text></View>
            </View>

            {/* FILAS DE DATOS (WRAP FALSE PARA NO CORTARSE A LA MITAD) */}
            {data.map((u, i) => (
                <View key={i} style={styles.tableRow} wrap={false}>
                    <View style={[styles.tableCol, styles.wEmp]}><Text>{u.empresa}</Text></View>
                    <View style={[styles.tableCol, styles.wUser]}><Text>{u.usuario}</Text></View>
                    <View style={[styles.tableCol, styles.wMode]}><Text>{u.modo}</Text></View>
                    <View style={[styles.tableCol, styles.wStatus]}>
                        <Text style={{color: u.estado === 'Presente' ? 'green' : 'red'}}>{u.estado}</Text>
                    </View>
                    <View style={[styles.tableCol, styles.wTime]}><Text>{u.hora_inicio}</Text></View>
                    <View style={[styles.tableCol, styles.wTimeEnd, styles.lastCol]}><Text>{u.hora_fin}</Text></View>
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