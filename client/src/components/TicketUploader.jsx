import { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Loader2, MapPin, UploadCloud } from 'lucide-react';

export default function TicketUploader({ onUpload, isLoading, useGps, onToggleGps, gpsStatus }) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [localError, setLocalError] = useState('');

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  const handleFile = (file) => {
    setLocalError('');
    if (!file) return;
    if (!allowedTypes.includes(file.type)) {
      setLocalError('Please upload a PDF, JPG, PNG, or WEBP file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setLocalError('File size must be under 10 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = () => {
    if (!selectedFile) {
      setLocalError('Select a bus or train ticket first.');
      return;
    }
    onUpload(selectedFile);
  };

  const isPdf = selectedFile?.type === 'application/pdf';

  return (
    <div className="card uploader-card">
      <div className="card-header">
        <div>
          <h2>1. Upload Your Ticket</h2>
          <p className="muted">
            Supports bus &amp; train tickets in PDF, JPG, PNG, or WEBP format (max 10 MB).
          </p>
        </div>
      </div>

      <div
        className={`dropzone ${dragActive ? 'drag-active' : ''} ${selectedFile ? 'has-file' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {selectedFile ? (
          <div className="selected-file">
            <span className="file-icon">
              {isPdf ? <FileText size={28} /> : <ImageIcon size={28} />}
            </span>
            <div>
              <strong>{selectedFile.name}</strong>
              <p className="muted small">
                {(selectedFile.size / 1024).toFixed(1)} KB • Click to replace
              </p>
            </div>
          </div>
        ) : (
          <div className="dropzone-prompt">
            <span className="upload-circle">
              <UploadCloud size={28} />
            </span>
            <p>
              <strong>Drag &amp; drop your ticket here</strong> or click to browse
            </p>
            <span className="muted small">IRCTC, RedBus, AbhiBus, or any scanned ticket</span>
          </div>
        )}
      </div>

      <div className="uploader-options">
        <label className="checkbox-row">
          <input type="checkbox" checked={useGps} onChange={(e) => onToggleGps(e.target.checked)} />
          <MapPin size={15} />
          <span>Use my current GPS location to find the nearest bus station</span>
        </label>
        {gpsStatus && <span className="small muted">{gpsStatus}</span>}
      </div>

      {localError && <div className="alert alert-error">{localError}</div>}

      <button
        type="button"
        className="btn btn-primary btn-lg btn-block"
        onClick={handleSubmit}
        disabled={isLoading || !selectedFile}
      >
        {isLoading ? (
          <>
            <Loader2 size={18} className="spin" />
            <span>Extracting Ticket Details &amp; Finding Station…</span>
          </>
        ) : (
          <>
            <UploadCloud size={18} />
            <span>Extract Details with OCR</span>
          </>
        )}
      </button>
    </div>
  );
}
