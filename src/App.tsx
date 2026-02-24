/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { analyzeDecision, type DecisionAnalysis } from "@/services/gemini";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader } from "@/components/ui/loader";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { CheckCircle2, XCircle, AlertTriangle, ArrowRight, RefreshCw, Scale, ShieldAlert, Zap, Target, TrendingUp, Brain, Download } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";

export default function App() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DecisionAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const analysis = await analyzeDecision(input);
      setResult(analysis);
    } catch (err) {
      console.error(err);
      setError("Analiz sırasında bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setInput("");
    setError(null);
  };

  const downloadPDF = async () => {
    const element = document.getElementById("analysis-result");
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        scale: 2, // Higher quality
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save("mindy-analiz-raporu.pdf");
    } catch (err) {
      console.error("PDF oluşturulurken hata:", err);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto font-sans">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Brain className="text-white w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Mindy</h1>
        </div>
        {result && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={downloadPDF} className="gap-2 hidden md:flex">
              <Download className="w-4 h-4" />
              PDF İndir
            </Button>
            <Button variant="outline" onClick={reset} className="gap-2">
              <RefreshCw className="w-4 h-4" />
              Yeni Analiz
            </Button>
          </div>
        )}
      </header>

      <main>
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto mt-12"
            >
              <Card className="border-stone-200 shadow-md">
                <CardHeader>
                  <CardTitle className="text-3xl font-light text-center mb-2">Kararsız mı kaldın?</CardTitle>
                  <CardDescription className="text-center text-lg">
                    Durumu anlat, yapay zeka senin için avantajları, dezavantajları ve riskleri analiz etsin.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Örnek: İstanbul'dan İzmir'e taşınmalı mıyım? Mevcut işim iyi ama İzmir'de yaşam kalitesi daha yüksek olabilir..."
                    className="min-h-[150px] text-lg p-4 resize-none"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  {error && <p className="text-red-500 text-sm">{error}</p>}
                  <Button 
                    className="w-full h-12 text-lg gap-2" 
                    onClick={handleAnalyze} 
                    disabled={loading || !input.trim()}
                  >
                    {loading ? <Loader className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
                    {loading ? "Analiz Ediliyor..." : "Analiz Et"}
                  </Button>
                </CardContent>
              </Card>
              
              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center opacity-60">
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white p-3 rounded-full shadow-sm border border-stone-100">
                    <Target className="w-6 h-6 text-indigo-500" />
                  </div>
                  <h3 className="font-medium">SWOT Analizi</h3>
                  <p className="text-sm">Güçlü ve zayıf yönleri keşfet</p>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white p-3 rounded-full shadow-sm border border-stone-100">
                    <Scale className="w-6 h-6 text-emerald-500" />
                  </div>
                  <h3 className="font-medium">Artı & Eksi</h3>
                  <p className="text-sm">Avantaj ve dezavantajları tart</p>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white p-3 rounded-full shadow-sm border border-stone-100">
                    <TrendingUp className="w-6 h-6 text-amber-500" />
                  </div>
                  <h3 className="font-medium">Stratejik Tavsiye</h3>
                  <p className="text-sm">Sonuç odaklı öneriler al</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
              id="analysis-result"
            >
              {/* Header Summary */}
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-stone-900">{result.title}</h2>
                <p className="text-lg text-stone-600 leading-relaxed max-w-3xl">{result.summary}</p>
              </div>

              {/* Pros & Cons */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="border-l-4 border-l-emerald-500">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="w-5 h-5" />
                      Avantajlar (Pros)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {result.pros.map((item, i) => (
                        <li key={i} className="flex items-start gap-3 text-stone-700">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-red-500">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-red-700">
                      <XCircle className="w-5 h-5" />
                      Dezavantajlar (Cons)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {result.cons.map((item, i) => (
                        <li key={i} className="flex items-start gap-3 text-stone-700">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              {/* Comparison Table (if exists) */}
              {result.comparison && (
                <Card className="overflow-hidden">
                  <CardHeader className="bg-stone-50 border-b border-stone-100">
                    <CardTitle>Karşılaştırma: {result.comparison.optionA} vs {result.comparison.optionB}</CardTitle>
                  </CardHeader>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-stone-500 uppercase bg-stone-50">
                        <tr>
                          <th className="px-6 py-3">Kriter</th>
                          <th className="px-6 py-3 text-center">{result.comparison.optionA}</th>
                          <th className="px-6 py-3 text-center">{result.comparison.optionB}</th>
                          <th className="px-6 py-3">Neden?</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.comparison.criteria.map((c, i) => (
                          <tr key={i} className="bg-white border-b border-stone-100 hover:bg-stone-50">
                            <td className="px-6 py-4 font-medium text-stone-900">{c.name}</td>
                            <td className="px-6 py-4 text-center">
                              {c.winner === "A" && <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />}
                              {c.winner === "Tie" && <span className="text-stone-400">-</span>}
                            </td>
                            <td className="px-6 py-4 text-center">
                              {c.winner === "B" && <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />}
                              {c.winner === "Tie" && <span className="text-stone-400">-</span>}
                            </td>
                            <td className="px-6 py-4 text-stone-600">{c.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}

              {/* SWOT Analysis */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold flex items-center gap-2">
                    <Target className="w-5 h-5" /> SWOT Analizi
                  </h3>
                  <Button variant="ghost" size="sm" onClick={downloadPDF} className="md:hidden gap-2 text-indigo-600">
                    <Download className="w-4 h-4" />
                    PDF
                  </Button>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <SwotCard title="Güçlü Yönler (Strengths)" items={result.swot.strengths} color="bg-blue-50 border-blue-200 text-blue-900" icon={<Zap className="w-4 h-4 text-blue-600" />} />
                  <SwotCard title="Zayıf Yönler (Weaknesses)" items={result.swot.weaknesses} color="bg-orange-50 border-orange-200 text-orange-900" icon={<AlertTriangle className="w-4 h-4 text-orange-600" />} />
                  <SwotCard title="Fırsatlar (Opportunities)" items={result.swot.opportunities} color="bg-emerald-50 border-emerald-200 text-emerald-900" icon={<TrendingUp className="w-4 h-4 text-emerald-600" />} />
                  <SwotCard title="Tehditler (Threats)" items={result.swot.threats} color="bg-red-50 border-red-200 text-red-900" icon={<ShieldAlert className="w-4 h-4 text-red-600" />} />
                </div>
              </div>

              {/* Recommendation */}
              <Card className="bg-indigo-50 border-indigo-100">
                <CardHeader>
                  <CardTitle className="text-indigo-900 flex items-center gap-2">
                    <ArrowRight className="w-5 h-5" />
                    Sonuç ve Tavsiye
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-indigo-900/80 leading-relaxed">
                  <ReactMarkdown>{result.recommendation}</ReactMarkdown>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function SwotCard({ title, items, color, icon }: { title: string, items: string[], color: string, icon: React.ReactNode }) {
  return (
    <div className={`p-5 rounded-xl border ${color}`}>
      <h4 className="font-semibold mb-3 flex items-center gap-2">
        {icon}
        {title}
      </h4>
      <ul className="space-y-2 text-sm opacity-90">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-1.5 w-1 h-1 rounded-full bg-current shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

