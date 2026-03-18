import { useState, useEffect } from 'react';
import { BudgetItem, StoreBudget, BudgetComparison } from './types';
import {
  Plus,
  Trash2,
  Calculator,
  Store,
  Info,
  CheckCircle2,
  AlertCircle,
  ArrowRightLeft,
  Package,
  DollarSign,
  Hash,
  LayoutGrid,
  Download,
  MapPin,
  Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoUrl from './logo.png';

export default function App() {
  const [globalLocation, setGlobalLocation] = useState('');
  const [globalDate, setGlobalDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [stores, setStores] = useState<StoreBudget[]>([
    { storeName: '', observations: '', items: [{ id: 1, description: '', unitPrice: 0, quantity: 1, total: 0 }], grandTotal: 0 }
  ]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatInputCurrency = (value: number) => {
    if (isNaN(value) || value === 0) return '';
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleCurrencyInput = (storeIndex: number, itemIndex: number, inputValue: string) => {
    const onlyDigits = inputValue.replace(/\D/g, '');
    const numericValue = Number(onlyDigits) / 100;
    updateItem(storeIndex, itemIndex, 'unitPrice', numericValue);
  };

  const addStore = () => {
    setStores([...stores, { storeName: '', observations: '', items: [{ id: 1, description: '', unitPrice: 0, quantity: 1, total: 0 }], grandTotal: 0 }]);
  };

  const removeStore = (storeIndex: number) => {
    const newStores = stores.filter((_, i) => i !== storeIndex);
    setStores(newStores.length ? newStores : [{ storeName: '', observations: '', items: [{ id: 1, description: '', unitPrice: 0, quantity: 1, total: 0 }], grandTotal: 0 }]);
  };

  const updateStoreObservations = (storeIndex: number, text: string) => {
    const newStores = [...stores];
    newStores[storeIndex].observations = text;
    setStores(newStores);
  };

  const updateStoreName = (storeIndex: number, name: string) => {
    const newStores = [...stores];
    newStores[storeIndex].storeName = name;
    setStores(newStores);
  };

  const addItem = (storeIndex: number) => {
    const newStores = [...stores];
    const items = newStores[storeIndex].items;
    const nextId = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
    items.push({ id: nextId, description: '', unitPrice: 0, quantity: 1, total: 0 });
    setStores(newStores);
  };

  const removeItem = (storeIndex: number, itemIndex: number) => {
    const newStores = [...stores];
    newStores[storeIndex].items = newStores[storeIndex].items.filter((_, i) => i !== itemIndex);
    calculateTotals(storeIndex, newStores);
  };

  const updateItem = (storeIndex: number, itemIndex: number, field: keyof BudgetItem, value: any) => {
    const newStores = [...stores];
    const item = newStores[storeIndex].items[itemIndex];

    if (field === 'unitPrice' || field === 'quantity') {
      const numValue = parseFloat(value) || 0;
      (item as any)[field] = numValue;
      item.total = item.unitPrice * item.quantity;
    } else {
      (item as any)[field] = value;
    }

    calculateTotals(storeIndex, newStores);
  };

  const calculateTotals = (storeIndex: number, currentStores: StoreBudget[]) => {
    const store = currentStores[storeIndex];
    store.grandTotal = store.items.reduce((sum, item) => sum + item.total, 0);
    setStores([...currentStores]);
  };

  const generatePDF = async () => {
    const doc = new jsPDF();

    let logoImg: HTMLImageElement | null = null;
    try {
      logoImg = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = logoUrl;
      });
    } catch (e) {
      console.warn('Could not load logo for PDF', e);
    }

    // Draw Premium Header Background
    doc.setFillColor(235, 239, 243); // slate slightly darker
    doc.rect(0, 0, 210, 40, 'F');

    // Bottom accent border (Emerald-700)
    doc.setFillColor(4, 120, 87);
    doc.rect(0, 40, 210, 1.5, 'F');

    if (logoImg) {
      const imgWidth = logoImg.width;
      const imgHeight = logoImg.height;
      const ratio = imgWidth / imgHeight;

      let targetHeight = 20;
      let targetWidth = targetHeight * ratio;

      if (targetWidth > 50) {
        targetWidth = 50;
        targetHeight = targetWidth / ratio;
      }

      // Center vertically within the 40px height header
      const yOffset = (40 - targetHeight) / 2;
      doc.addImage(logoImg, 'PNG', 14, yOffset, targetWidth, targetHeight);
    }

    // Add company text info (left side)
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFont('helvetica', 'bold');
    doc.text('FORT FRUIT LTDA', 75, 17);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.setFont('helvetica', 'normal');
    doc.text('ALAMEDA CEASA - BELÉM - PA', 75, 23);
    doc.text('CNPJ: 02.338.006/0001-07', 75, 28);

    // Add Document Title (right side)
    doc.setFontSize(18);
    doc.setTextColor(4, 120, 87); // emerald-700
    doc.setFont('helvetica', 'bold');
    doc.text('ORÇAMENTO', 196, 21, { align: 'right' });

    // Add Date (right side)
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.setFont('helvetica', 'normal');

    // Parse the YYYY-MM-DD back to DD/MM/YYYY
    const dateParts = globalDate.split('-');
    const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : '';
    doc.text(`Emitido em: ${formattedDate}`, 196, 26, { align: 'right' });

    if (globalLocation) {
      doc.setFontSize(8);
      doc.setTextColor(4, 120, 87); // emerald-700
      doc.setFont('helvetica', 'bold');
      doc.text(`Destino: ${globalLocation.toUpperCase()}`, 196, 31, { align: 'right' });
    }

    let yPos = 55;

    // Find the lowest total among valid stores
    const validTotals = stores.map(s => s.grandTotal).filter(t => t > 0);
    const lowestTotal = validTotals.length > 0 ? Math.min(...validTotals) : -1;

    stores.forEach((store, index) => {
      // Add a page if yPos is getting close to the bottom
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      } else if (index !== 0) {
        yPos += 15;
      }

      // Store Header
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.setFont('helvetica', 'bold');
      const storeTitle = `Fornecedor: ${store.storeName || 'Não informado'}`;
      doc.text(storeTitle, 14, yPos);
      const titleWidth = doc.getTextWidth(storeTitle);

      // Check if it's the lowest price and mark it
      const isLowest = store.grandTotal > 0 && store.grandTotal === lowestTotal && stores.length > 1;
      if (isLowest) {
        doc.setFontSize(10);
        doc.setTextColor(4, 120, 87); // emerald-700
        doc.setFont('helvetica', 'bolditalic');
        doc.text('- MELHOR PREÇO', 14 + titleWidth + 4, yPos);
      }

      // Approval Checkbox on right side
      doc.setDrawColor(100);
      doc.setLineWidth(0.3);
      doc.rect(173, yPos - 4.5, 5, 5); // x, y, w, h
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.setFont('helvetica', 'bold');
      doc.text('APROVAR', 180, yPos - 0.5);

      yPos += 5;

      const tableData = store.items.map(item => [
        item.description || '-',
        item.quantity.toString(),
        formatCurrency(item.unitPrice),
        formatCurrency(item.total)
      ]);

      autoTable(doc, {
        startY: yPos,
        head: [['Descrição do Item', 'Qtd', 'Preço Unitário', 'Total']],
        body: tableData,
        foot: [['', '', 'Total Geral:', formatCurrency(store.grandTotal)]],
        theme: 'striped',
        headStyles: { fillColor: [4, 120, 87] }, // emerald-700
        footStyles: { fillColor: [240, 253, 244], textColor: [4, 120, 87], fontStyle: 'bold' },
        margin: { left: 14, right: 14 }
      });

      yPos = (doc as any).lastAutoTable.finalY + 10;
    });

    // Add side-by-side observations block at the bottom
    const storesWithObs = stores.filter(s => s.observations && s.observations.trim() !== '');
    if (storesWithObs.length > 0) {
      if (yPos > 230) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0);
      doc.text('Observação:', 14, yPos);
      yPos += 10;

      const colWidth = 180 / storesWithObs.length;
      let maxYOffset = 0;

      storesWithObs.forEach((store, idx) => {
        const xPos = 14 + (idx * colWidth);
        let currY = yPos;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0);
        doc.text(store.storeName || `Loja ${idx + 1}`, xPos, currY);
        currY += 5;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(80);

        const splitText = doc.splitTextToSize(store.observations || '', colWidth - 5);
        doc.text(splitText, xPos, currY);

        const yOffset = 5 + (splitText.length * 4);
        if (yOffset > maxYOffset) {
          maxYOffset = yOffset;
        }
      });

      yPos += maxYOffset + 10;
    }

    // Add Signature Line
    yPos += 30;
    if (yPos > 270) {
      doc.addPage();
      yPos = 40;
    }

    doc.setDrawColor(0);
    doc.setLineWidth(0.4);

    // Draw line centered horizontally (A4 width is 210, center is 105)
    // Line width: 90
    const startX = (210 - 90) / 2;
    doc.line(startX, yPos, startX + 90, yPos);

    // Signature text
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text('Assinatura', 105, yPos + 6, { align: 'center' });

    doc.save('orcamentos_fort_fruit.pdf');
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      {/* Header */}
      <header className="bg-white text-stone-900 py-6 border-b border-stone-200 shadow-sm">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center">
            <img src={logoUrl} alt="Logo Fort Fruit" className="h-14 object-contain" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Global Location and Date Box */}
        <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6 mb-8 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 w-full flex items-center gap-4">
            <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl shadow-inner">
              <MapPin className="w-6 h-6" />
            </div>
            <div className="flex-1 relative">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">Local / Setor de Destino</label>
              <input
                type="text"
                value={globalLocation}
                onChange={(e) => setGlobalLocation(e.target.value)}
                placeholder="Ex: RH, TI, Faturamento, etc."
                className="w-full text-lg font-bold text-stone-700 bg-transparent border-b-2 border-stone-100 focus:border-emerald-500 outline-none pb-2 transition-colors placeholder:text-stone-300 placeholder:font-normal"
              />
            </div>
          </div>

          <div className="w-full md:w-1/3 flex items-center gap-4">
            <div className="bg-stone-50 text-stone-600 p-3 rounded-xl shadow-inner hidden sm:block">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="flex-1 relative">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">Data de Emissão</label>
              <input
                type="date"
                value={globalDate}
                onChange={(e) => setGlobalDate(e.target.value)}
                className="w-full text-lg font-bold text-stone-700 bg-transparent border-b-2 border-stone-100 focus:border-emerald-500 outline-none pb-2 transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="space-y-12">
          <AnimatePresence mode="popLayout">
            {stores.map((store, sIdx) => {
              const validTotals = stores.map(s => s.grandTotal).filter(t => t > 0);
              const lowestTotal = validTotals.length > 0 ? Math.min(...validTotals) : -1;
              const isLowest = store.grandTotal > 0 && store.grandTotal === lowestTotal && stores.length > 1;

              return (
                <motion.section
                  key={sIdx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`bg-white rounded-3xl shadow-xl overflow-hidden border ${isLowest ? 'border-emerald-400 ring-2 ring-emerald-50' : 'border-stone-200'}`}
                >
                  {/* Store Header */}
                  <div className="bg-stone-900 text-white px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                      <div className="bg-emerald-500/20 p-2 rounded-lg">
                        <Store className="w-6 h-6 text-emerald-400" />
                      </div>
                      <input
                        type="text"
                        value={store.storeName}
                        onChange={(e) => updateStoreName(sIdx, e.target.value)}
                        placeholder="Nome da Loja / Fornecedor"
                        className="bg-transparent border-b-2 border-stone-700 focus:border-emerald-400 outline-none text-xl font-bold py-1 w-full md:w-56 transition-colors placeholder:text-stone-600"
                      />
                      {isLowest && (
                        <div className="hidden lg:flex items-center gap-1 bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/30">
                          ⭐ Melhor Preço
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                      <div className="text-right">
                        <p className="text-stone-400 text-[10px] uppercase tracking-widest font-bold">Total Geral</p>
                        <p className="text-2xl font-black text-emerald-400">{formatCurrency(store.grandTotal)}</p>
                      </div>
                      <button
                        onClick={() => removeStore(sIdx)}
                        className="p-2 hover:bg-red-500/20 text-stone-500 hover:text-red-400 rounded-full transition-all"
                        title="Remover Loja"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Items Table */}
                  <div className="p-8">
                    <div className="space-y-4">
                      <div className="hidden md:grid grid-cols-12 gap-4 px-2 text-[11px] font-black uppercase tracking-wider text-stone-400 mb-2">
                        <div className="col-span-6">Descrição do Item</div>
                        <div className="col-span-2 text-right">Preço Unit.</div>
                        <div className="col-span-1 text-center">Qtd.</div>
                        <div className="col-span-2 text-right">Total</div>
                        <div className="col-span-1"></div>
                      </div>

                      <AnimatePresence mode="popLayout">
                        {store.items.map((item, iIdx) => (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-stone-50/50 p-4 rounded-2xl border border-stone-100 hover:border-emerald-200 transition-all group"
                          >
                            {/* Mobile Labels */}
                            <div className="col-span-1 md:col-span-6 space-y-1">
                              <label className="md:hidden text-[10px] font-bold text-stone-400 uppercase">Descrição</label>
                              <div className="relative">
                                <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300" />
                                <input
                                  type="text"
                                  value={item.description}
                                  onChange={(e) => updateItem(sIdx, iIdx, 'description', e.target.value)}
                                  placeholder="Ex: Notebook Inspiron"
                                  className="w-full pl-10 pr-4 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-semibold"
                                />
                              </div>
                            </div>

                            <div className="col-span-1 md:col-span-2 space-y-1">
                              <label className="md:hidden text-[10px] font-bold text-stone-400 uppercase">Preço Unitário</label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">R$</span>
                                <input
                                  type="text"
                                  value={formatInputCurrency(item.unitPrice)}
                                  onChange={(e) => handleCurrencyInput(sIdx, iIdx, e.target.value)}
                                  placeholder="0,00"
                                  className="w-full pl-9 pr-4 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-mono text-right"
                                />
                              </div>
                            </div>

                            <div className="col-span-1 md:col-span-1 space-y-1">
                              <label className="md:hidden text-[10px] font-bold text-stone-400 uppercase">Qtd</label>
                              <div className="relative">
                                <input
                                  type="number"
                                  value={item.quantity || ''}
                                  onChange={(e) => updateItem(sIdx, iIdx, 'quantity', e.target.value)}
                                  placeholder="1"
                                  className="w-full px-2 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-bold text-center"
                                />
                              </div>
                            </div>

                            <div className="col-span-1 md:col-span-2 space-y-1">
                              <label className="md:hidden text-[10px] font-bold text-stone-400 uppercase">Total Item</label>
                              <div className="bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-xl text-right">
                                <span className="text-xs font-bold text-emerald-600 mr-2">R$</span>
                                <span className="text-sm font-black text-emerald-700">{item.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                              </div>
                            </div>

                            <div className="col-span-1 md:col-span-1 flex justify-end">
                              <button
                                onClick={() => removeItem(sIdx, iIdx)}
                                className="p-2 text-stone-300 hover:text-red-500 transition-colors"
                                title="Remover Item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>

                    {/* Add Item Button */}
                    <button
                      onClick={() => addItem(sIdx)}
                      className="mt-6 w-full py-4 border-2 border-dashed border-stone-200 rounded-2xl text-stone-400 hover:text-emerald-600 hover:border-emerald-300 hover:bg-emerald-50 transition-all flex items-center justify-center gap-2 font-bold text-sm"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Adicionar Novo Item</span>
                    </button>

                    {/* Observations */}
                    <div className="mt-8 border-t border-stone-100 pt-6">
                      <label className="flex items-center gap-2 text-sm font-bold text-stone-600 mb-3">
                        <Info className="w-4 h-4 text-emerald-500" />
                        Observações / Configurações (exibidas no final do PDF)
                      </label>
                      <textarea
                        value={store.observations || ''}
                        onChange={(e) => updateStoreObservations(sIdx, e.target.value)}
                        placeholder={`Ex: Intel Core i5\n16 GB Memoria Ram\nSSD 512 GB\nMonitor 27"`}
                        className="w-full p-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm min-h-[120px] resize-y text-stone-700"
                      ></textarea>
                    </div>
                  </div>
                </motion.section>
              );
            })}
          </AnimatePresence>

          {stores.length === 0 && (
            <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-stone-200">
              <Store className="w-12 h-12 text-stone-200 mx-auto mb-4" />
              <p className="text-stone-400 mb-6">Nenhuma loja adicionada. Comece criando o seu primeiro formulário.</p>
              <button
                onClick={addStore}
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-full transition-all text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-1"
              >
                <Plus className="w-5 h-5" />
                <span>Adicionar Primeira Loja</span>
              </button>
            </div>
          )}

          {/* Action buttons at the bottom */}
          {stores.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-12 pb-8">
              <button
                onClick={addStore}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white text-emerald-700 hover:bg-emerald-50 border-2 border-emerald-100 px-10 py-4 rounded-full shadow-md hover:shadow-lg transition-all font-bold text-lg"
              >
                <Plus className="w-6 h-6" />
                <span>Adicionar Mais Uma Loja</span>
              </button>

              <button
                onClick={generatePDF}
                className="w-full sm:w-auto flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-500 text-white px-10 py-4 rounded-full shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all font-black text-lg"
              >
                <Download className="w-6 h-6" />
                <span>Gerar Relatório em PDF</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-500 py-12 mt-12 border-t border-stone-800">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm font-medium uppercase tracking-widest mb-2">Fort Fruit</p>
          <p className="text-xs">© 2026 - Sistema de Gestão de Compras Interno</p>
        </div>
      </footer>
    </div>
  );
}
