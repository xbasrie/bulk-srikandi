import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { Settings2, RefreshCw } from 'lucide-react';

export default function GlobalConfig({ token, decodedToken, config, setConfig }) {
  const [options, setOptions] = useState({
    unitKerja: [],
    jenisNaskah: [],
    sifatNaskah: [],
    klasifikasi: [],
    tujuan: [],
    verifikator: [],
    penandatangan: []
  });

  const [loading, setLoading] = useState({
    unitKerja: false,
    jenisNaskah: false,
    sifatNaskah: false,
    klasifikasi: false,
    tujuan: false,
    verifikator: false,
    penandatangan: false,
    nomor: false,
  });

  const parseSelect2 = (res) => {
    if (res.data?.results) return res.data.results;
    if (res.data?.data) return res.data.data.map(item => ({ id: item.id || item.value, text: item.text || item.label || item.nama }));
    if (res.data?.rows) return res.data.rows.map(item => ({ id: item.id || item.value, text: item.text || item.label || item.nama }));
    if (Array.isArray(res.data)) return res.data.map(item => ({ id: item.id || item.value, text: item.text || item.label || item.nama }));
    return [];
  };

  const fetchUnitKerja = async () => {
    setLoading(l => ({ ...l, unitKerja: true }));
    try {
      const res = await api.get(`/master/api/tatanaskah/penomoran-otomatis/get-unit-kerja?page=1&rows=50&search=&public_organisasi_id=${decodedToken.public_organisasi_id}`);
      setOptions(o => ({ ...o, unitKerja: parseSelect2(res) }));
    } catch (e) {
      console.error(e);
    }
    setLoading(l => ({ ...l, unitKerja: false }));
  };

  const fetchGeneric = async (key, url) => {
    setLoading(l => ({ ...l, [key]: true }));
    try {
      const res = await api.get(url);
      setOptions(o => ({ ...o, [key]: parseSelect2(res) }));
    } catch (e) {
      console.error(e);
    }
    setLoading(l => ({ ...l, [key]: false }));
  };

  const fetchNomorNaskah = async () => {
    if (!config.unitKerja || !config.jenisNaskah || !config.sifatNaskah || !config.klasifikasi) return;
    setLoading(l => ({ ...l, nomor: true }));
    try {
      const url = `/master/api/tatanaskah/penomoran-otomatis/get-nomor?singkatan_org=Kk.13.29.01&jenis_naskah_id=${config.jenisNaskah.id}&sifat_naskah_id=${config.sifatNaskah.id}&klasifikasi_id=${config.klasifikasi.id}&tipe_nomor=SURAT KELUAR&organisasi_id=${config.unitKerja.id}`;
      const res = await api.get(url);
      setConfig(c => ({ ...c, nomorNaskah: res.data?.nomor || res.data || 'Gagal generate' }));
    } catch (e) {
      console.error(e);
    }
    setLoading(l => ({ ...l, nomor: false }));
  };

  useEffect(() => {
    fetchUnitKerja();
    fetchGeneric('tujuan', `/user/api/pengguna/tujuan/select2?cursor=&search=&select-target=utama-internal-dan-srikandi&organisasi_id=${decodedToken.organisasi_id}`);
    fetchGeneric('verifikator', `/user/api/pengguna/verifikator/select2?cursor=&search=&select-target=verifikator&organisasi_id=${decodedToken.organisasi_id}`);
    fetchGeneric('penandatangan', `/user/api/pengguna/daftar-penandatangan/select2?cursor=&search=&select-target=penandatangan&organisasi_id=${decodedToken.organisasi_id}`);
  }, [decodedToken]);

  useEffect(() => {
    if (config.unitKerja) {
      const unitId = config.unitKerja.id;
      const pubId = decodedToken.public_organisasi_id;
      const orgId = decodedToken.organisasi_id;
      const role = decodedToken.role;

      fetchGeneric('jenisNaskah', `/master/api/tatanaskah/jenis-naskah/select?cursor=&search=&select-target=select-jenis-naskah-by-unitkerja&role=${role}&unitkerja=${unitId}&public_organisasi_id=${pubId}`);
      fetchGeneric('sifatNaskah', `/master/api/tatanaskah/sifat-naskah/select?cursor=&search=&select-target=select-sifat-naskah-by-unitkerja&role=${role}&unitkerja=${unitId}&public_organisasi_id=${pubId}`);
      fetchGeneric('klasifikasi', `/master/api/klasifikasi/select?cursor=&search=&select-target=klasifikasi-by-unitkerja&role=${role}&unitkerja=${unitId}&organisasi_id=${orgId}&public_organisasi_id=${pubId}`);
    }
  }, [config.unitKerja]);

  const handleChange = (key, selectedId) => {
    const selectedObj = options[key]?.find(o => o.id.toString() === selectedId.toString()) || null;
    setConfig(c => ({ ...c, [key]: selectedObj }));
  };

  return (
    <div className="card">
      <h2 className="card-title">
        <Settings2 size={20} />
        Master Data & Konfigurasi Global
      </h2>
      
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">
            Unit Kerja {loading.unitKerja && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.unitKerja?.id || ''} 
            onChange={(e) => handleChange('unitKerja', e.target.value)}
          >
            <option value="">-- Pilih Unit Kerja --</option>
            {options.unitKerja.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            Jenis Naskah {loading.jenisNaskah && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.jenisNaskah?.id || ''} 
            onChange={(e) => handleChange('jenisNaskah', e.target.value)}
            disabled={!config.unitKerja}
          >
            <option value="">-- Pilih Jenis Naskah --</option>
            {options.jenisNaskah.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            Sifat Naskah {loading.sifatNaskah && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.sifatNaskah?.id || ''} 
            onChange={(e) => handleChange('sifatNaskah', e.target.value)}
            disabled={!config.unitKerja}
          >
            <option value="">-- Pilih Sifat Naskah --</option>
            {options.sifatNaskah.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            Klasifikasi {loading.klasifikasi && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.klasifikasi?.id || ''} 
            onChange={(e) => handleChange('klasifikasi', e.target.value)}
            disabled={!config.unitKerja}
          >
            <option value="">-- Pilih Klasifikasi --</option>
            {options.klasifikasi.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">
            Tujuan {loading.tujuan && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.tujuan?.id || ''} 
            onChange={(e) => handleChange('tujuan', e.target.value)}
          >
            <option value="">-- Pilih Tujuan --</option>
            {options.tujuan.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            Verifikator {loading.verifikator && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.verifikator?.id || ''} 
            onChange={(e) => handleChange('verifikator', e.target.value)}
          >
            <option value="">-- Pilih Verifikator --</option>
            {options.verifikator.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            Penandatangan {loading.penandatangan && <RefreshCw size={12} className="animate-spin" style={{display: 'inline'}} />}
          </label>
          <select 
            className="form-control" 
            value={config.penandatangan?.id || ''} 
            onChange={(e) => handleChange('penandatangan', e.target.value)}
          >
            <option value="">-- Pilih Penandatangan --</option>
            {options.penandatangan.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.text || opt.nama}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
          <label className="form-label">Nomor Naskah</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="text" 
              className="form-control" 
              value={config.nomorNaskah}
              onChange={(e) => setConfig({ ...config, nomorNaskah: e.target.value })}
            />
            <button 
              className="btn btn-primary" 
              onClick={fetchNomorNaskah}
              disabled={loading.nomor || !config.unitKerja || !config.jenisNaskah || !config.sifatNaskah || !config.klasifikasi}
            >
              {loading.nomor ? <RefreshCw size={18} className="animate-spin" /> : 'Generate Nomor'}
            </button>
          </div>
        </div>
      </div>
      
      <details style={{ marginTop: '1rem' }}>
        <summary style={{ color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.875rem' }}>Pengaturan Tambahan (Metadata)</summary>
        <div className="form-row" style={{ marginTop: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Organisasi Created Nama</label>
            <input type="text" className="form-control" value={config.organisasi_created_nama} onChange={e => setConfig({...config, organisasi_created_nama: e.target.value})} />
          </div>
          <div className="form-group">
            <label className="form-label">Public Created Nama</label>
            <input type="text" className="form-control" value={config.public_created_nama} onChange={e => setConfig({...config, public_created_nama: e.target.value})} />
          </div>
          <div className="form-group">
            <label className="form-label">Jabatan Created Nama</label>
            <input type="text" className="form-control" value={config.jabatan_created_nama} onChange={e => setConfig({...config, jabatan_created_nama: e.target.value})} />
          </div>
        </div>
      </details>
    </div>
  );
}
