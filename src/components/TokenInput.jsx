import React from 'react';
import { KeyRound, CheckCircle2 } from 'lucide-react';

export default function TokenInput({ token, setToken, decodedToken }) {
  return (
    <div className="card">
      <h2 className="card-title">
        <KeyRound size={20} />
        Otentikasi (Bearer Token)
      </h2>
      <div className="form-group">
        <label className="form-label">Masukkan Bearer Token Anda</label>
        <input 
          type="text" 
          className="form-control"
          placeholder="eyJ0eXAi..."
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
      </div>
      
      {decodedToken && (
        <div className="badge badge-success" style={{ marginTop: '0.5rem' }}>
          <CheckCircle2 size={14} />
          Token Valid: {decodedToken.nama} ({decodedToken.desc_role})
        </div>
      )}
    </div>
  );
}
