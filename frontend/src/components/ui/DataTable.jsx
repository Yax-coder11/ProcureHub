function DataTable({ columns = [], rows = [], emptyMessage = 'No records found.' }) {
  if (!rows.length) {
    return <div className="card shadow-sm border-0"><div className="card-body text-center text-muted py-5">{emptyMessage}</div></div>
  }

  return (
    <div className="card shadow-sm border-0">
      <div className="table-responsive overflow-x-auto w-full">
        <table className="table table-hover align-middle mb-0 min-w-max w-full" style={{ minWidth: '950px' }}>
          <thead className="table-light">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="whitespace-nowrap">{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id || index}>
                {columns.map((column) => (
                  <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default DataTable
