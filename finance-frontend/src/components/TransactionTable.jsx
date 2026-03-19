import { Link } from 'react-router-dom';

function TransactionTable({ data, chartTextColor, handleDelete, page, setPage }) {
  return (
    <>
      <div className="table-responsive">
          <table className="table table-hover mt-2 align-middle" style={{ color: chartTextColor }}>
          <thead className="table-light">
              <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Action</th>
              </tr>
          </thead>
          <tbody>
              {data.transactions.map((t) => (
              <tr key={t.id}>
                  <td>{t.date}</td>
                  <td>{t.category}</td>
                  <td>
                    <span className={`badge ${t.type === 'Income' ? 'bg-success' : 'bg-danger'}`}>{t.type}</span>
                  </td>
                  <td className="fw-bold">₹ {t.amount}</td>
                  <td>
                  <Link to={`/edit/${t.id}`} className="btn btn-sm btn-outline-warning me-2">✏️</Link>
                  <button onClick={() => handleDelete(t.id)} className="btn btn-sm btn-outline-danger">🗑️</button>
                  </td>
              </tr>
              ))}
              {data.transactions.length === 0 && (
              <tr><td colSpan="5" className="text-center p-3 opacity-50">No transactions found.</td></tr>
              )}
          </tbody>
          </table>
      </div>

      {/* Pagination is handled here by the worker! */}
      <div className="d-flex justify-content-center gap-2 mt-3">
        <button className="btn btn-sm btn-outline-primary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="align-self-center small">Page {data.pagination.current_page} of {data.pagination.total_pages}</span>
        <button className="btn btn-sm btn-outline-primary" disabled={page === data.pagination.total_pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}

export default TransactionTable;