import React from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLayoutContext } from '@/providers/LayoutContext';
import type { SheetLine } from '../../domain/rules/purchase-lines';
import { usePurchaseSheetImport } from '../hooks/usePurchaseSheetImport';
import { BulkPreviewStep } from './BulkPreviewStep';
import { BulkUploadStep } from './BulkUploadStep';

interface BulkPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Recibe las filas del Excel para ponerlas en la pantalla del ingreso. */
  onLoadLines: (lines: SheetLine[]) => void;
}

/** Ingreso masivo desde Excel en dos pasos: subir el archivo y revisar la vista previa. Las filas pasan a la pantalla del ingreso, donde se elige el proveedor y se registra. El flujo vive en `usePurchaseSheetImport`. */
export const BulkPurchaseModal: React.FC<BulkPurchaseModalProps> = ({ isOpen, onClose, onLoadLines }) => {
  const { selectedBranchId, selectedBranchName } = useLayoutContext();

  const sheet = usePurchaseSheetImport({
    branchId: selectedBranchId || undefined,
    onLoad: (lines) => {
      onLoadLines(lines);
      onClose();
    },
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-4xl w-full bg-card border border-border rounded-2xl shadow-2xl p-6 text-foreground">
        <DialogHeader className="border-b border-border pb-3">
 <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            <span>Ingreso Masivo de Mercancía (Excel)</span>
          </DialogTitle>
        </DialogHeader>

        {sheet.items.length === 0 ? (
          <BulkUploadStep
            branchId={selectedBranchId || undefined}
            branchName={selectedBranchName}
            fileInputRef={sheet.fileInputRef}
            onPickFile={sheet.pickFile}
            onFileSelected={sheet.onFileSelected}
          />
        ) : (
          <BulkPreviewStep
            fileName={sheet.fileName}
            items={sheet.items}
            errors={sheet.errors}
            names={sheet.names}
            errorCount={sheet.errorCount}
            branchId={selectedBranchId || undefined}
            branchName={selectedBranchName}
            globalError={sheet.globalError}
            isValidating={sheet.isValidating}
            isValidated={sheet.isValidated}
            canConfirm={sheet.canConfirm}
            onReset={sheet.reset}
            onConfirm={sheet.loadToScreen}
            onCancel={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
export default BulkPurchaseModal;
