export default function DashboardPlaceholder({ title }) {
  return (
    <>
      <header style={styles.header}>
        <h1 style={styles.title}>{title}</h1>
      </header>
      <div style={styles.content} />
    </>
  )
}

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    margin: 0,
    color: '#0f172a',
  },
  content: {
    flex: 1,
  },
}
