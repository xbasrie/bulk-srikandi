import React, { useState, useEffect, useRef } from 'react';
import api from '../lib/api';
import JSZip from 'jszip';
import { 
  Download, 
  RefreshCw, 
  CheckSquare, 
  Square, 
  FileText, 
  Search, 
  ChevronDown, 
  Info,
  Check,
  Archive,
  Files
} from 'lucide-react';
import Swal from 'sweetalert2';

// Nama file unduhan: pakai nama original, tapi ekstensinya mengikuti
// file_convert. Srikandi mengonversi upload Word menjadi PDF, jadi file
// yang diunduh isinya PDF — kalau namanya tetap .docx, file tidak bisa dibuka.
const getDownloadFileName = (doc) => {
  const baseName = doc.file_name_original || doc.file_convert || `Dokumen_${doc.id}`;
  const cleanName = baseName.replace(/[/\\?%*:|"<>]/g, '_');
  const convertExt = (doc.file_convert || '').match(/\.([a-z0-9]+)$/i);
  const ext = convertExt ? `.${convertExt[1].toLowerCase()}` : '.pdf';
  const nameWithoutExt = cleanName.replace(
    /\.(docx?|pdf|xlsx?|pptx?|odt|ods|odp|rtf|txt|jpe?g|png)$/i,
    ''
  );
  return `${nameWithoutExt}${ext}`;
};

const BulkDownload = ({ token, decodedToken }) => {
  const [documents, setDocuments] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const sentinelRef = useRef(null);

  const getFilterParams = () => {
    return [
      'filters%5Btanggal%5D%5Bvalue%5D=',
      'filters%5Bnomor%5D%5Bvalue%5D=',
      'filters%5Bhal%5D%5Bvalue%5D=',
      'filters%5Borganisasi_created_nama%5D%5Bvalue%5D=',
      'filters%5Bstatus_verifikator%5D%5Bvalue%5D=',
      'filters%5Bstatus_penandatangan%5D%5Bvalue%5D=',
      'filters%5Bstatus_send%5D%5Bvalue%5D=',
      'filters%5Bstatus_berkas%5D%5Bvalue%5D='
    ].join('&');
  };

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const filterParams = getFilterParams();
      const url = `/naskah-keluar/api/log-naskah/log-naskah-keluar?cursor=null&rows=50&user_id=${decodedToken.id}&sortField=&sortOrder=null&${filterParams}`;
      const res = await api.get(url);
      
      if (res.data && res.data.success) {
        const items = res.data.result.data || [];
        setDocuments(items);
        setSelectedIds([]);
        setNextCursor(res.data.result.next_cursor || null);
      } else {
        Swal.fire('Gagal', 'Gagal mengambil data log naskah', 'error');
      }
    } catch (error) {
      console.error(error);
      Swal.fire('Error', error.message || 'Terjadi kesalahan saat mengambil data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMoreDocuments = async () => {
    if (!nextCursor || isLoadingMore || isLoading) return;
    
    setIsLoadingMore(true);
    try {
      const filterParams = getFilterParams();
      const encodedCursor = encodeURIComponent(nextCursor);
      const url = `/naskah-keluar/api/log-naskah/log-naskah-keluar?cursor=${encodedCursor}&rows=50&user_id=${decodedToken.id}&sortField=&sortOrder=null&${filterParams}`;
      const res = await api.get(url);
      
      if (res.data && res.data.success) {
        const newItems = res.data.result.data || [];
        setDocuments(prev => {
          const existingIds = new Set(prev.map(item => item.id));
          const uniqueNew = newItems.filter(item => !existingIds.has(item.id));
          return [...prev, ...uniqueNew];
        });
        setNextCursor(res.data.result.next_cursor || null);
      }
    } catch (error) {
      console.error('Error loading more documents:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Otomatis memuat data saat user scroll ke bagian bawah tabel
  useEffect(() => {
    if (!sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextCursor && !isLoading && !isLoadingMore) {
          loadMoreDocuments();
        }
      },
      { threshold: 0.1 }
    );
    
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [nextCursor, isLoading, isLoadingMore]);

  const handleSelectAll = () => {
    if (documents.length === 0) return;
    if (selectedIds.length === documents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(documents.map(doc => doc.id));
    }
  };

  const handleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Unduh 1 file tunggal langsung sebagai blob PDF
  const downloadSingle = async (doc) => {
    try {
      const fileConvert = encodeURIComponent(doc.file_convert);
      const filePath = encodeURIComponent(doc.file_path);
      const url = `/storage/geturlpreview?filename=${fileConvert}&folder=${filePath}&bucket=srikandi-prod`;
      
      const res = await api.get(url);
      if (res.data && res.data.url) {
        const fileRes = await fetch(res.data.url);
        if (!fileRes.ok) throw new Error(`HTTP ${fileRes.status}`);
        const blob = await fileRes.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        const fileName = getDownloadFileName(doc);
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      } else {
        Swal.fire('Gagal', 'URL berkas tidak ditemukan', 'warning');
      }
    } catch (err) {
      console.error('Download single error:', err);
      Swal.fire('Error', 'Gagal mengunduh berkas: ' + (err.message || ''), 'error');
    }
  };

  // Unduh semua file terpilih dan gabungkan ke dalam 1 file ZIP (Bebas blokir browser!)
  const downloadAsZip = async () => {
    if (selectedIds.length === 0) return;
    
    setIsDownloading(true);
    const selectedDocs = documents.filter(doc => selectedIds.includes(doc.id));
    const zip = new JSZip();
    let successCount = 0;
    const usedNames = new Set();
    
    for (let i = 0; i < selectedDocs.length; i++) {
      const doc = selectedDocs[i];
      setDownloadProgress(`Mengambil berkas ${i + 1} dari ${selectedDocs.length}...`);
      
      try {
        const fileConvert = encodeURIComponent(doc.file_convert);
        const filePath = encodeURIComponent(doc.file_path);
        const url = `/storage/geturlpreview?filename=${fileConvert}&folder=${filePath}&bucket=srikandi-prod`;
        
        const res = await api.get(url);
        if (res.data && res.data.url) {
          const fileRes = await fetch(res.data.url);
          if (!fileRes.ok) throw new Error(`HTTP ${fileRes.status}`);
          const buffer = await fileRes.arrayBuffer();
          
          let fileName = getDownloadFileName(doc);
          if (usedNames.has(fileName)) {
            const extIdx = fileName.lastIndexOf('.');
            if (extIdx !== -1) {
              fileName = `${fileName.slice(0, extIdx)}_${i + 1}${fileName.slice(extIdx)}`;
            } else {
              fileName = `${fileName}_${i + 1}.pdf`;
            }
          }
          usedNames.add(fileName);
          
          zip.file(fileName, buffer);
          successCount++;
        }
      } catch (err) {
        console.error('Gagal mengambil file untuk ZIP:', doc.id, err);
      }
    }
    
    if (successCount === 0) {
      setIsDownloading(false);
      setDownloadProgress(null);
      Swal.fire('Gagal', 'Tidak ada berkas yang berhasil diunduh.', 'error');
      return;
    }
    
    setDownloadProgress('Mengompresi ke dalam ZIP...');
    try {
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const blobUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = blobUrl;
      const today = new Date().toISOString().slice(0, 10);
      a.download = `Srikandi_Naskah_Keluar_${today}_${successCount}_berkas.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      
      Swal.fire('Selesai!', `Berhasil mengunduh ${successCount} berkas dalam 1 file ZIP.`, 'success');
    } catch (zipErr) {
      console.error('ZIP error:', zipErr);
      Swal.fire('Error', 'Gagal membuat file ZIP: ' + zipErr.message, 'error');
    } finally {
      setIsDownloading(false);
      setDownloadProgress(null);
    }
  };

  // Unduh satu per satu sebagai file PDF terpisah
  const downloadSeparate = async () => {
    if (selectedIds.length === 0) return;
    
    setIsDownloading(true);
    const selectedDocs = documents.filter(doc => selectedIds.includes(doc.id));
    let successCount = 0;
    
    for (let i = 0; i < selectedDocs.length; i++) {
      const doc = selectedDocs[i];
      setDownloadProgress(`Mengunduh berkas ${i + 1} dari ${selectedDocs.length}...`);
      
      try {
        const fileConvert = encodeURIComponent(doc.file_convert);
        const filePath = encodeURIComponent(doc.file_path);
        const url = `/storage/geturlpreview?filename=${fileConvert}&folder=${filePath}&bucket=srikandi-prod`;
        
        const res = await api.get(url);
        if (res.data && res.data.url) {
          const fileRes = await fetch(res.data.url);
          if (!fileRes.ok) throw new Error(`HTTP ${fileRes.status}`);
          const blob = await fileRes.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          const fileName = getDownloadFileName(doc);
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
          successCount++;
          
          // Delay agar browser tidak mendeteksi spam unduhan
          await new Promise(r => setTimeout(r, 800));
        }
      } catch (err) {
        console.error('Download error for', doc.id, err);
      }
    }
    
    setIsDownloading(false);
    setDownloadProgress(null);
    Swal.fire({
      title: 'Proses Selesai',
      text: `Berhasil memproses ${successCount} dari ${selectedDocs.length} berkas. Jika ada berkas yang tidak terunduh, pastikan izin "Automatic Downloads" telah diizinkan pada browser Anda.`,
      icon: 'info'
    });
  };

  const filteredDocuments = documents.filter(doc => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const nomor = (doc.nomor || '').toLowerCase();
    const hal = (doc.hal || '').toLowerCase();
    const file = (doc.file_name_original || doc.file_convert || '').toLowerCase();
    const jenis = (doc.jenis_naskah_nama || '').toLowerCase();
    return nomor.includes(query) || hal.includes(query) || file.includes(query) || jenis.includes(query);
  });

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header Info & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#f8fafc' }}>
            <FileText size={26} color="var(--accent-color)" /> Log Naskah Keluar
          </h2>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Pilih naskah untuk mengunduh berkas secara massal langsung dari Srikandi.
          </p>
        </div>

        {/* Action Buttons Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button 
            className="btn-secondary" 
            onClick={fetchDocuments} 
            disabled={isLoading || isDownloading}
            title="Muat ulang data dari server"
          >
            <RefreshCw size={17} className={isLoading ? 'animate-spin' : ''} />
            {isLoading ? 'Mengambil Data...' : documents.length === 0 ? 'Ambil Data' : 'Muat Ulang'}
          </button>

          {documents.length > 0 && (
            <button 
              className="btn-secondary" 
              onClick={handleSelectAll}
              style={{ fontSize: '0.85rem' }}
            >
              {selectedIds.length === documents.length ? 'Batal Pilih Semua' : `Pilih Semua (${documents.length})`}
            </button>
          )}

          {/* Tombol Download ZIP (Rekomendasi Utama) */}
          <button 
            className="btn-download-action" 
            onClick={downloadAsZip} 
            disabled={selectedIds.length === 0 || isLoading || isDownloading}
            title="Unduh semua berkas terpilih dalam 1 arsip ZIP (Bebas blokir browser)"
          >
            <Archive size={18} />
            {isDownloading ? (
              <span>{downloadProgress}</span>
            ) : (
              <span>Download ZIP ({selectedIds.length})</span>
            )}
          </button>

          {/* Tombol Opsi Download Terpisah */}
          <button 
            className="btn-secondary" 
            onClick={downloadSeparate} 
            disabled={selectedIds.length === 0 || isLoading || isDownloading}
            title="Unduh satu per satu sebagai file PDF terpisah"
            style={{ fontSize: '0.85rem' }}
          >
            <Files size={16} />
            <span>Pisah PDF ({selectedIds.length})</span>
          </button>
        </div>
      </div>

      {/* Info Status Note */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem', 
        background: 'rgba(59, 130, 246, 0.08)', 
        border: '1px solid rgba(59, 130, 246, 0.2)', 
        padding: '0.65rem 1rem', 
        borderRadius: '8px', 
        fontSize: '0.85rem', 
        color: '#bfdbfe' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Info size={18} style={{ flexShrink: 0, color: 'var(--accent-color)' }} />
          <span>
            <strong>Tips:</strong> Gunakan <strong>"Download ZIP"</strong> agar semua berkas langsung terunduh dalam 1 arsip tanpa terhalang proteksi pemblokir unduhan otomatis pada browser.
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      {documents.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '260px' }}>
            <Search size={17} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text"
              placeholder="Cari berdasarkan nomor, hal, atau nama file..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
              style={{ paddingLeft: '2.4rem', fontSize: '0.875rem' }}
            />
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Menampilkan <strong>{filteredDocuments.length}</strong> dari <strong>{documents.length}</strong> naskah termuat
            {selectedIds.length > 0 && (
              <span style={{ marginLeft: '0.5rem', color: '#60a5fa', fontWeight: 600 }}>
                ({selectedIds.length} dipilih)
              </span>
            )}
          </div>
        </div>
      )}

      {/* Table Container with Sticky Header and Auto Scroll */}
      <div className="data-table-container" style={{ maxHeight: '620px', overflowY: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '38%', minWidth: '280px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div 
                    onClick={handleSelectAll} 
                    style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    title={selectedIds.length === documents.length ? 'Batal pilih semua' : 'Pilih semua'}
                  >
                    {documents.length > 0 && selectedIds.length === documents.length ? (
                      <CheckSquare size={19} color="#60a5fa" />
                    ) : (
                      <Square size={19} color="var(--text-secondary)" />
                    )}
                  </div>
                  <span>File Dokumen</span>
                </div>
              </th>
              <th style={{ width: '22%', minWidth: '170px' }}>Nomor Naskah</th>
              <th style={{ width: '25%', minWidth: '200px' }}>Hal / Ringkasan</th>
              <th style={{ width: '15%', minWidth: '110px' }}>Tanggal</th>
              <th style={{ width: '10%', minWidth: '100px' }}>Status</th>
              <th style={{ width: '50px', textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-secondary)' }}>
                  {isLoading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                      <RefreshCw size={28} className="animate-spin" color="var(--accent-color)" />
                      <span>Sedang memuat data naskah keluar dari Srikandi...</span>
                    </div>
                  ) : (
                    <div>
                      <FileText size={36} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                      <p style={{ margin: 0 }}>Belum ada data yang dimuat.</p>
                      <button 
                        className="btn-secondary" 
                        onClick={fetchDocuments}
                        style={{ marginTop: '0.75rem' }}
                      >
                        <RefreshCw size={16} /> Ambil Data Sekarang
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ) : filteredDocuments.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
                  Tidak ada dokumen yang cocok dengan pencarian "<strong>{searchQuery}</strong>".
                </td>
              </tr>
            ) : (
              filteredDocuments.map(doc => {
                const isSelected = selectedIds.includes(doc.id);
                return (
                  <tr 
                    key={doc.id} 
                    className={isSelected ? 'selected-row' : ''}
                  >
                    {/* Centang di samping file nya */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                        <div 
                          onClick={() => handleSelect(doc.id)} 
                          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', marginTop: '2px' }}
                          title={isSelected ? 'Hapus pilihan' : 'Pilih dokumen ini'}
                        >
                          {isSelected ? (
                            <CheckSquare size={19} color="#60a5fa" />
                          ) : (
                            <Square size={19} color="var(--surface-border)" />
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                          <div 
                            onClick={() => handleSelect(doc.id)} 
                            style={{ 
                              cursor: 'pointer',
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '0.4rem', 
                              fontWeight: 600, 
                              color: isSelected ? '#93c5fd' : 'var(--text-primary)',
                              wordBreak: 'break-all',
                              fontSize: '0.875rem'
                            }}
                          >
                            <FileText size={16} color="var(--accent-color)" style={{ flexShrink: 0 }} />
                            <span>{doc.file_name_original || doc.file_convert || 'Dokumen Srikandi'}</span>
                          </div>
                          {doc.jenis_naskah_nama && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                              {doc.jenis_naskah_nama}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Nomor Naskah */}
                    <td>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {doc.nomor || '-'}
                      </span>
                    </td>

                    {/* Hal */}
                    <td>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {doc.hal || '-'}
                      </span>
                    </td>

                    {/* Tanggal */}
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {doc.tanggal || '-'}
                    </td>

                    {/* Status */}
                    <td>
                      <span className={`badge-status ${doc.status === 'TRANSAKSI' ? 'badge-transaksi' : doc.status === 'DRAFT' ? 'badge-draft' : 'badge-other'}`}>
                        {doc.status === 'TRANSAKSI' && <Check size={12} />}
                        {doc.status}
                      </span>
                    </td>

                    {/* Aksi Tunggal (Unduh 1 file langsung) */}
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => downloadSingle(doc)}
                        className="btn-secondary"
                        style={{ padding: '6px', borderRadius: '6px' }}
                        title="Unduh file ini secara langsung"
                      >
                        <Download size={15} color="var(--accent-color)" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Sentinel Intersection Observer Target untuk Infinite Scroll */}
        <div ref={sentinelRef} style={{ height: '20px' }} />
      </div>

      {/* Footer / Load More Status */}
      {documents.length > 0 && (
        <div style={{ marginTop: '0.25rem' }}>
          {nextCursor ? (
            <button 
              className="btn-load-more" 
              onClick={loadMoreDocuments} 
              disabled={isLoadingMore}
            >
              {isLoadingMore ? (
                <>
                  <RefreshCw size={17} className="animate-spin" />
                  Memuat 50 naskah berikutnya...
                </>
              ) : (
                <>
                  <ChevronDown size={18} />
                  Muat 50 Naskah Lagi (Scroll ke bawah atau klik di sini)
                </>
              )}
            </button>
          ) : (
            <div style={{ textAlign: 'center', padding: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              ✓ Semua naskah telah berhasil dimuat ({documents.length} dokumen).
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BulkDownload;
