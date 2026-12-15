import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Empty, ErrorAlert, Loading, Pill, errorMessage } from '../../components/ui';

export const AdminEquipmentPage = () => {
  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const data = await api.get(`/equipment${qs}`);
      setEquipment(data.equipment || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1>Equipment Oversight</h1>
      <p className="muted">
        Read-only institution-wide stock view. Manage stock from the
        Sports Manager equipment page.
      </p>
      <ErrorAlert error={error} />

      <div className="card">
        <label className="field" style={{ maxWidth: 320 }}>
          Search equipment
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or category"
          />
        </label>

        {loading ? (
          <Loading label="Loading equipment…" />
        ) : equipment.length === 0 ? (
          <Empty>No equipment found in your institution.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Available</th>
                  <th>Outstanding</th>
                  <th>Damaged</th>
                  <th>Lost</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((item) => {
                  const outstanding =
                    item.totalQuantity -
                    item.availableQuantity -
                    item.damagedQuantity -
                    item.lostQuantity;
                  return (
                    <tr key={item._id}>
                      <td>{item.name}</td>
                      <td>{item.category}</td>
                      <td>
                        <Pill tone={item.availableQuantity > 0 ? 'good' : 'bad'}>
                          {item.availableQuantity}
                        </Pill>
                      </td>
                      <td>{outstanding}</td>
                      <td>{item.damagedQuantity}</td>
                      <td>{item.lostQuantity}</td>
                      <td>{item.totalQuantity}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
