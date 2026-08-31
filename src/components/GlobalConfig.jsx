import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { Settings2, RefreshCw } from 'lucide-react';
import AsyncSelect from 'react-select/async';

export default function GlobalConfig({ token, decodedToken, config, setConfig }) {
  const parseSelect2 = (res) => {
    const data = res.data?.result?.data || res.data?.result || res.data?.data || res.data;
    if (Array.isArray(data)) {
      return data.map(item => ({ 
        value: item.id || item.value, 
        label: item.text || item.kode_nama || item.jenis_naskah || item.sifat_naskah || item.nama_full || item.nama || item.label,
        ...item
      }));
    }
    return [];
  };

  const fetchInstansi = async () => {
    try {
      const res = await api.get(`/user/api/organisasi/instansi/${decodedToken.public_organisasi_id}`);
      if (res.data?.result?.nama) {
        setConfig(c => ({ ...c, public_created_nama: res.data.result.nama }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMetadata = async () => {
    try {
      const url = `/naskah-keluar/api/log-naskah/log-naskah-keluar?cursor=null&rows=10&user_id=${decodedToken.id}&sortField=&sortOrder=null&filters%5Btanggal%5D%5Bvalue%5D=&filters%5Bnomor%5D%5Bvalue%5D=&filters%5Bhal%5D%5Bvalue%5D=&filters%5Borganisasi_created_nama%5D%5Bvalue%5D=&filters%5Bstatus_verifikator%5D%5Bvalue%5D=&filters%5Bstatus_penandatangan%5D%5Bvalue%5D=&filters%5Bstatus_send%5D%5Bvalue%5D=&filters%5Bstatus_berkas%5D%5Bvalue%5D=`;
      const res = await api.get(url);
      const data = res.data?.result?.data;
      if (data && data.length > 0) {
        const firstItem = data[0];
        setConfig(c => ({ 
          ...c, 
          organisasi_created_nama: firstItem.organisasi_created_nama || c.organisasi_created_nama,
          public_created_nama: firstItem.public_created_nama || c.public_created_nama,
          jabatan_created_nama: firstItem.jabatan_created_nama || c.jabatan_created_nama
        }));
      } else {
        console.warn("Data log-naskah-keluar kosong.");
      }
    } catch (e) {
      console.error("Gagal mengambil metadata:", e);
    }
  };

  useEffect(() => {
    if (decodedToken) {
      fetchInstansi();
      fetchMetadata();
    }
  }, [decodedToken]);

  const loadUnitKerja = async (inputValue) => {
    try {
      const res = await api.get(`/master/api/tatanaskah/penomoran-otomatis/get-unit-kerja?page=1&rows=50&search=${inputValue || 'SURABAYA'}&public_organisasi_id=${decodedToken.public_organisasi_id}`);
      return parseSelect2(res);
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const loadGeneric = async (inputValue, urlTemplate) => {
    try {
      const url = urlTemplate.replace('__SEARCH__', inputValue || '');
      const res = await api.get(url);
      return parseSelect2(res);
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const handleChange = (key, selectedOption) => {
    if (Array.isArray(selectedOption)) {
      setConfig(c => ({
        ...c,
        [key]: selectedOption.map(opt => ({ id: opt.value, text: opt.label, original: opt }))
      }));
    } else {
      setConfig(c => ({ 
        ...c, 
        [key]: selectedOption ? { id: selectedOption.value, text: selectedOption.label, original: selectedOption } : null 
      }));
    }
  };

  const selectStyles = {
    control: (base) => ({
      ...base,
      backgroundColor: 'var(--input-bg)',
      borderColor: 'var(--input-border)',
      color: 'var(--text-primary)',
    }),
    singleValue: (base) => ({
      ...base,
      color: 'var(--text-primary)',
    }),
    input: (base) => ({
      ...base,
      color: 'var(--text-primary)',
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: '#1e293b',
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isFocused ? '#334155' : 'transparent',
      color: 'white',
      cursor: 'pointer'
    })
  };

  return (
    <div className="card">
      <h2 className="card-title">
        <Settings2 size={20} />
        Master Data & Konfigurasi Global
      </h2>
      
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Unit Kerja</label>
          <AsyncSelect 
            cacheOptions 
            defaultOptions
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={loadUnitKerja}
            onChange={(opt) => handleChange('unitKerja', opt)}
            placeholder="Cari Unit Kerja..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Jenis Naskah</label>
          <AsyncSelect 
            cacheOptions 
            defaultOptions
            key={config.unitKerja?.id || 'jenis'}
            isDisabled={!config.unitKerja}
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={(inputValue) => loadGeneric(inputValue, `/master/api/tatanaskah/jenis-naskah/select?cursor=&search=__SEARCH__&select-target=select-jenis-naskah-by-unitkerja&role=${decodedToken.role}&unitkerja=${config.unitKerja?.id}&public_organisasi_id=${decodedToken.public_organisasi_id}`)}
            onChange={(opt) => handleChange('jenisNaskah', opt)}
            placeholder="Cari Jenis Naskah..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Sifat Naskah</label>
          <AsyncSelect 
            cacheOptions 
            defaultOptions
            key={config.unitKerja?.id || 'sifat'}
            isDisabled={!config.unitKerja}
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={(inputValue) => loadGeneric(inputValue, `/master/api/tatanaskah/sifat-naskah/select?cursor=&search=__SEARCH__&select-target=select-sifat-naskah-by-unitkerja&role=${decodedToken.role}&unitkerja=${config.unitKerja?.id}&public_organisasi_id=${decodedToken.public_organisasi_id}`)}
            onChange={(opt) => handleChange('sifatNaskah', opt)}
            placeholder="Cari Sifat Naskah..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Klasifikasi</label>
          <AsyncSelect 
            cacheOptions 
            defaultOptions
            key={config.unitKerja?.id || 'klasifikasi'}
            isDisabled={!config.unitKerja}
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={(inputValue) => loadGeneric(inputValue, `/master/api/klasifikasi/select?cursor=&search=__SEARCH__&select-target=klasifikasi-by-unitkerja&role=${decodedToken.role}&unitkerja=${config.unitKerja?.id}&organisasi_id=${decodedToken.organisasi_id}&public_organisasi_id=${decodedToken.public_organisasi_id}`)}
            onChange={(opt) => handleChange('klasifikasi', opt)}
            placeholder="Cari Klasifikasi..."
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Tujuan</label>
          <AsyncSelect 
            cacheOptions 
            defaultOptions
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={(inputValue) => loadGeneric(inputValue, `/user/api/pengguna/tujuan/select2?cursor=&search=__SEARCH__&select-target=utama-internal-dan-srikandi&organisasi_id=${decodedToken.organisasi_id}`)}
            onChange={(opt) => handleChange('tujuan', opt)}
            placeholder="Cari Tujuan..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Verifikator</label>
          <AsyncSelect 
            isMulti
            cacheOptions 
            defaultOptions
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={(inputValue) => loadGeneric(inputValue, `/user/api/pengguna/verifikator/select2?cursor=&search=__SEARCH__&select-target=verifikator&organisasi_id=${decodedToken.organisasi_id}`)}
            onChange={(opt) => handleChange('verifikator', opt)}
            placeholder="Cari Verifikator..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Penandatangan</label>
          <AsyncSelect 
            isMulti
            cacheOptions 
            defaultOptions
            styles={selectStyles}
            menuPortalTarget={document.body}
            loadOptions={(inputValue) => loadGeneric(inputValue, `/user/api/pengguna/daftar-penandatangan/select2?cursor=&search=__SEARCH__&select-target=penandatangan&organisasi_id=${decodedToken.organisasi_id}`)}
            onChange={(opt) => handleChange('penandatangan', opt)}
            placeholder="Cari Penandatangan..."
          />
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
