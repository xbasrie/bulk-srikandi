import React, { useState, useRef, useEffect, useCallback } from 'react';
import { KeyRound, CheckCircle2, XCircle, ClipboardPaste, Clock, AlertTriangle, ChevronDown, ChevronUp, Trash2, Shield, Eye, EyeOff, Info } from 'lucide-react';
import { jwtDecode } from 'jwt-decode';

export default function TokenInput({ token, setToken, decodedToken }) {
  const [showGuide, setShowGuide] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [pasteFlash, setPasteFlash] = useState(false);
  const [tokenError, setTokenError] = useState(null);
  const [expiryInfo, setExpiryInfo] = useState(null);
  const inputRef = useRef(null);

  // Calculate token expiry info
  useEffect(() => {
    if (decodedToken?.exp) {
      const now = Math.floor(Date.now() / 1000);
      const remaining = decodedToken.exp - now;
      
      if (remaining <= 0) {
        setExpiryInfo({ status: 'expired', text: 'Token sudah expired!', remaining: 0 });
      } else if (remaining < 300) { // < 5 minutes
        const mins = Math.floor(remaining / 60);
        setExpiryInfo({ status: 'critical', text: `Expired dalam ${mins} menit`, remaining });
      } else if (remaining < 3600) { // < 1 hour
        const mins = Math.floor(remaining / 60);
        setExpiryInfo({ status: 'warning', text: `Expired dalam ${mins} menit`, remaining });
      } else {
        const hours = Math.floor(remaining / 3600);
        const mins = Math.floor((remaining % 3600) / 60);
        setExpiryInfo({ status: 'ok', text: `Expired dalam ${hours}j ${mins}m`, remaining });
      }
    } else {
      setExpiryInfo(null);
    }
  }, [decodedToken]);

  // Update expiry countdown every minute
  useEffect(() => {
    if (!decodedToken?.exp) return;
    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = decodedToken.exp - now;
      if (remaining <= 0) {
        setExpiryInfo({ status: 'expired', text: 'Token sudah expired!', remaining: 0 });
      } else if (remaining < 300) {
        const mins = Math.floor(remaining / 60);
        setExpiryInfo({ status: 'critical', text: `Expired dalam ${mins} menit`, remaining });
      } else if (remaining < 3600) {
        const mins = Math.floor(remaining / 60);
        setExpiryInfo({ status: 'warning', text: `Expired dalam ${mins} menit`, remaining });
      } else {
        const hours = Math.floor(remaining / 3600);
        const mins = Math.floor((remaining % 3600) / 60);
        setExpiryInfo({ status: 'ok', text: `Expired dalam ${hours}j ${mins}m`, remaining });
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [decodedToken]);

  const handleTokenChange = useCallback((value) => {
    // Clean "Bearer " prefix if user pastes the whole header
    let cleanValue = value.trim();
    if (cleanValue.toLowerCase().startsWith('bearer ')) {
      cleanValue = cleanValue.substring(7).trim();
    }
    // Remove surrounding quotes
    cleanValue = cleanValue.replace(/^['"]|['"]$/g, '');
    
    setToken(cleanValue);
    setTokenError(null);

    if (cleanValue) {
      try {
        jwtDecode(cleanValue);
        // Token is valid JWT - error will be cleared
      } catch {
        setTokenError('Format token tidak valid. Pastikan token berupa JWT.');
      }
    }
  }, [setToken]);

  const handlePaste = useCallback((e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    
    // Flash animation
    setPasteFlash(true);
    setTimeout(() => setPasteFlash(false), 800);
    
    handleTokenChange(pastedText);
  }, [handleTokenChange]);

  const clearToken = useCallback(() => {
    setToken('');
    setTokenError(null);
    setExpiryInfo(null);
    inputRef.current?.focus();
  }, [setToken]);

  const maskedToken = token
    ? `${token.substring(0, 20)}${'•'.repeat(Math.min(30, token.length - 20))}${token.substring(token.length - 10)}`
    : '';

  return (
    <div className={`card token-card ${pasteFlash ? 'token-paste-flash' : ''}`}>
      <div className="token-header">
        <h2 className="card-title" style={{ marginBottom: 0 }}>
          <KeyRound size={20} />
          Otentikasi (Bearer Token)
        </h2>
        
        {decodedToken && expiryInfo && (
          <div className={`token-expiry-badge ${expiryInfo.status}`}>
            {expiryInfo.status === 'expired' ? <XCircle size={12} /> :
             expiryInfo.status === 'critical' ? <AlertTriangle size={12} /> :
             <Clock size={12} />}
            {expiryInfo.text}
          </div>
        )}
      </div>

      <div className="form-group" style={{ marginBottom: '0.75rem' }}>
        <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>Masukkan Bearer Token Anda</span>
          <button 
            type="button"
            className="token-guide-toggle"
            onClick={() => setShowGuide(!showGuide)}
          >
            <Info size={14} />
            Cara ambil token
            {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </label>

        {showGuide && (
          <div className="token-guide">
            <div className="token-guide-steps">
              <div className="token-guide-step">
                <span className="token-guide-step-num">1</span>
                <span>Buka <strong>web Srikandi</strong> dan <strong>login</strong> seperti biasa</span>
              </div>
              <div className="token-guide-step">
                <span className="token-guide-step-num">2</span>
                <span>Tekan <kbd>F12</kbd> untuk buka DevTools</span>
              </div>
              <div className="token-guide-step">
                <span className="token-guide-step-num">3</span>
                <span>Klik tab <strong>Network</strong></span>
              </div>
              <div className="token-guide-step">
                <span className="token-guide-step-num">4</span>
                <span>Klik/navigasi apapun di Srikandi (agar muncul request)</span>
              </div>
              <div className="token-guide-step">
                <span className="token-guide-step-num">5</span>
                <span>Klik salah satu request API, lalu cari <strong>Authorization</strong> di tab Headers</span>
              </div>
              <div className="token-guide-step">
                <span className="token-guide-step-num">6</span>
                <span>Copy nilai <code>Bearer eyJ...</code> dan paste di bawah</span>
              </div>
            </div>
            <div className="token-guide-tip">
              <AlertTriangle size={14} />
              <span>Prefix "Bearer " akan otomatis dihapus saat paste</span>
            </div>
          </div>
        )}
        
        <div className={`token-input-wrapper ${pasteFlash ? 'flash' : ''} ${tokenError ? 'error' : ''} ${decodedToken ? 'valid' : ''}`}>
          <ClipboardPaste size={16} className="token-input-icon" />
          <input 
            ref={inputRef}
            type={showToken ? 'text' : 'password'}
            className="token-input-field"
            placeholder="Paste token di sini (Ctrl+V)..."
            value={token}
            onChange={(e) => handleTokenChange(e.target.value)}
            onPaste={handlePaste}
            spellCheck={false}
            autoComplete="off"
          />
          {token && (
            <div className="token-input-actions">
              <button 
                type="button" 
                className="token-action-btn"
                onClick={() => setShowToken(!showToken)}
                title={showToken ? 'Sembunyikan token' : 'Tampilkan token'}
              >
                {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <button 
                type="button" 
                className="token-action-btn danger"
                onClick={clearToken}
                title="Hapus token"
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>

        {tokenError && (
          <div className="token-feedback error">
            <XCircle size={14} />
            {tokenError}
          </div>
        )}
      </div>
      
      {decodedToken && (
        <div className="token-info-panel">
          <div className="token-info-header">
            <Shield size={16} />
            <span>Token Valid — Tersimpan di Browser</span>
          </div>
          <div className="token-info-grid">
            <div className="token-info-item">
              <span className="token-info-label">Nama</span>
              <span className="token-info-value">{decodedToken.nama || '-'}</span>
            </div>
            <div className="token-info-item">
              <span className="token-info-label">Role</span>
              <span className="token-info-value">{decodedToken.desc_role || decodedToken.role || '-'}</span>
            </div>
            {decodedToken.nip && (
              <div className="token-info-item">
                <span className="token-info-label">NIP</span>
                <span className="token-info-value">{decodedToken.nip}</span>
              </div>
            )}
            {decodedToken.organisasi_id && (
              <div className="token-info-item">
                <span className="token-info-label">Organisasi ID</span>
                <span className="token-info-value">{decodedToken.organisasi_id}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
