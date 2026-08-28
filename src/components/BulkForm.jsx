import React, { useRef, useState } from 'react';
import { Plus, Trash2, Send, FileText, CheckCircle2, AlertCircle, Loader2, UploadCloud } from 'lucide-react';

const FileDropzone = ({ item, onFileSelect, disabled }) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        onFileSelect(file);
      } else {
        alert('Hanya file PDF yang diperbolehkan');
      }
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div 
      className={`drop-zone ${isDragActive ? 'drop-zone-active' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => !disabled && fileInputRef.current.click()}
      style={{ opacity: disabled ? 0.6 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
    >
      <input 
        type="file" 
        accept="application/pdf"
        style={{ display: 'none' }}
        ref={fileInputRef}
        onChange={handleChange}
        disabled={disabled}
      />
      {item.file ? (
        <>
          <CheckCircle2 size={24} color="var(--success-color)" />
          <span className="drop-zone-text" style={{ color: 'var(--success-color)', fontWeight: 600 }}>{item.file.name}</span>
        </>
      ) : (
        <>
          <UploadCloud size={24} color="var(--text-secondary)" />
          <span className="drop-zone-text">Pilih atau Drag & Drop File PDF</span>
        </>
      )}
    </div>
  );
};


export default function BulkForm({ data, setData, onProcess, isProcessing }) {
  const fileInputRefs = useRef({});

  const addRow = () => {
    setData([...data, { id: Date.now(), hal: '', ringkasan: '', file: null, status: 'idle', log: '' }]);
  };

  const removeRow = (id) => {
    setData(data.filter(item => item.id !== id));
  };

  const updateRow = (id, field, value) => {
    setData(data.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleFileChange = (id, e) => {
    if (e.target.files && e.target.files.length > 0) {
      updateRow(id, 'file', e.target.files[0]);
    }
  };

  const StatusIcon = ({ status }) => {
    if (status === 'loading') return <Loader2 size={16} className="animate-spin" />;
    if (status === 'success') return <CheckCircle2 size={16} />;
    if (status === 'error') return <AlertCircle size={16} />;
    return null;
  };

  const isFormValid = data.length > 0 && data.every(item => item.hal.trim() !== '' && item.ringkasan.trim() !== '' && item.file !== null);
  const pendingCount = data.filter(d => d.status !== 'success').length;

  return (
    <div className="card">
      <div className="card-title" style={{ justifyContent: 'space-between', display: 'flex' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={20} />
          Data Naskah Keluar (Bulk)
        </div>
        <button 
          className="btn btn-icon btn-primary" 
          onClick={addRow} 
          disabled={isProcessing}
          title="Tambah Baris"
        >
          <Plus size={20} />
        </button>
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        {data.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 0' }}>
            Belum ada data. Klik tombol + untuk menambah.
          </p>
        ) : (
          data.map((item, index) => (
            <div key={item.id} className="bulk-item">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Hal</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Contoh: SUKET BEKERJA..." 
                  value={item.hal}
                  onChange={(e) => updateRow(item.id, 'hal', e.target.value)}
                  disabled={isProcessing || item.status === 'success'}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Ringkasan</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ringkasan surat..." 
                  value={item.ringkasan}
                  onChange={(e) => updateRow(item.id, 'ringkasan', e.target.value)}
                  disabled={isProcessing || item.status === 'success'}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">File PDF</label>
                <FileDropzone 
                  item={item} 
                  onFileSelect={(file) => updateRow(item.id, 'file', file)} 
                  disabled={isProcessing || item.status === 'success'} 
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button 
                  className="btn btn-icon btn-danger" 
                  onClick={() => removeRow(item.id)}
                  disabled={isProcessing || data.length === 1}
                  title="Hapus Baris"
                >
                  <Trash2 size={20} />
                </button>
              </div>

              {/* Status and Log Row */}
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                <span className={`badge badge-${item.status}`}>
                  <StatusIcon status={item.status} />
                  {item.status.toUpperCase()}
                </span>
                {item.log && (
                  <span style={{ fontSize: '0.875rem', color: item.status === 'error' ? 'var(--danger-color)' : 'var(--text-secondary)' }}>
                    {item.log}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bulk-actions">
        <button 
          className="btn btn-primary" 
          style={{ width: '100%', maxWidth: '300px', fontSize: '1.1rem', padding: '1rem' }}
          onClick={onProcess}
          disabled={isProcessing || !isFormValid || pendingCount === 0}
        >
          {isProcessing ? (
            <><Loader2 size={24} className="animate-spin" /> Sedang Memproses...</>
          ) : (
            <><Send size={24} /> Kirim {pendingCount} Data</>
          )}
        </button>
      </div>
      
      {!isFormValid && data.length > 0 && !isProcessing && (
        <p style={{ textAlign: 'center', color: 'var(--danger-color)', marginTop: '1rem', fontSize: '0.875rem' }}>
          Lengkapi Hal, Ringkasan, dan File PDF untuk semua baris sebelum mengirim.
        </p>
      )}
    </div>
  );
}
