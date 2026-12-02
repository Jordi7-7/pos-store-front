import React from 'react';
import { AlertCircle, Building, FileDown, Upload } from 'lucide-react';
import { downloadPurchasesTemplate } from '@/lib/excelTemplates';

interface BulkUploadStepProps {
  branchId?: string;
  branchName?: string;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onPickFile: () => void;
  onFileSelected: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

/** Paso 1 del ingreso masivo: plantilla y zona para subir el archivo. El proveedor y la referencia se eligen después, en la pantalla del ingreso. */
export const BulkUploadStep: React.FC<BulkUploadStepProps> = ({ branchId, branchName, fileInputRef, onPickFile, onFileSelected }) => (
          <div className="space-y-6 py-4">
            <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-3">
 <h5 className="text-xs font-bold text-secondary flex items-center gap-1.5">
                <FileDown className="w-4 h-4 text-primary" />
                <span>Descarga la Plantilla de Ingresos</span>
              </h5>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Registra tus compras en lote subiendo un archivo Excel con las columnas: <strong className="text-secondary">SKU</strong> y <strong className="text-secondary">Cantidad</strong>. Los productos deben existir previamente en el catálogo.
              </p>
              <button
                type="button"
                onClick={downloadPurchasesTemplate}
                className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-bold border border-primary/20 bg-primary/5 hover:bg-primary/10 px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                Descargar Plantilla (.xlsx)
              </button>
            </div>

            {!branchId && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Para ingresar compras masivas, selecciona una sucursal en la barra superior.</span>
              </div>
            )}

            {branchId && (
              <span className="inline-flex items-center gap-1 text-xs text-primary font-semibold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                <Building className="w-2.5 h-2.5" />
                Sucursal: {branchName}
              </span>
            )}

            {/* Upload Zone */}
            <div 
              onClick={onPickFile}
              className={`border-2 border-dashed border-border hover:border-primary/50 bg-muted/10 hover:bg-muted/20 transition-all rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer group ${!branchId ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={onFileSelected}
                accept=".xlsx, .xls"
                className="hidden"
                disabled={!branchId}
              />
              <div className="w-12 h-12 rounded-full bg-primary/5 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                <Upload className="w-6 h-6 text-primary" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-xs font-bold text-secondary">Sube o arrastra tu archivo Excel de Cantidades</p>
                <p className="text-xs text-muted-foreground">Debe tener las columnas SKU y Cantidad</p>
              </div>
            </div>
          </div>
);
