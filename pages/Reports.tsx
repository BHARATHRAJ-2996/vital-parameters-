
import React, { useState, useCallback, useRef } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { useVitalsStore } from '../store/useVitalsStore';
import type { Report } from '../types';
import { generateReport } from '../services/geminiService';
import { DEFAULT_RULES } from '../lib/alertEngine';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import ReportPDF from './ReportPDF'; // The component to be rendered for PDF

const Reports: React.FC = () => {
    const { vitals, isDemoMode } = useVitalsStore();
    const [report, setReport] = useState<Report | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const pdfRef = useRef<HTMLDivElement>(null);

    const handleGenerateReport = useCallback(async () => {
        if (!isDemoMode || vitals.pulse.length < 100) { // Require some data
            setError("Start demo mode and collect more data to generate a report.");
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const result = await generateReport(vitals, DEFAULT_RULES);
            setReport(result);
        } catch (err) {
            console.error(err);
            setError("Failed to generate AI report. Check API key and console.");
            setReport(null);
        } finally {
            setIsLoading(false);
        }
    }, [vitals, isDemoMode]);

    const handleDownloadPDF = useCallback(async () => {
        const input = pdfRef.current;
        if (input) {
            try {
                const canvas = await html2canvas(input, {
                    scale: 2,
                    backgroundColor: '#111827', // bg-gray-900
                });
                const imgData = canvas.toDataURL('image/png');
                const pdf = new jsPDF({
                    orientation: 'portrait',
                    unit: 'pt',
                    format: 'a4',
                });
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                pdf.save('GuardianVitals-Weekly-Report.pdf');
            } catch (error) {
                console.error("Error generating PDF:", error);
                setError("Could not generate PDF.");
            }
        }
    }, []);

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Reports</h1>

            <Card>
                <CardHeader>
                    <CardTitle>Weekly Vitals Report</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-gray-400">
                        Generate a comprehensive, AI-powered summary of the last 7 days of vital data. This report is structured for clinical review and can be exported as a PDF.
                    </p>
                    <div className="flex space-x-4">
                        <Button onClick={handleGenerateReport} disabled={isLoading || !isDemoMode}>
                            {isLoading ? 'Generating Report...' : 'Generate with AI'}
                        </Button>
                        <Button onClick={handleDownloadPDF} disabled={!report} variant="secondary">
                            Download PDF
                        </Button>
                    </div>
                    {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
                </CardContent>
            </Card>

            {report && (
                <Card>
                    <CardHeader>
                        <CardTitle>Report Preview</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="p-4 border border-gray-700 rounded-lg overflow-auto">
                           <ReportPDF report={report} vitals={vitals} />
                        </div>
                    </CardContent>
                </Card>
            )}
            
            {/* Hidden component for PDF generation */}
            <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
                <div ref={pdfRef} style={{ width: '800px', backgroundColor: '#111827' }}>
                   {report && <ReportPDF report={report} vitals={vitals} />}
                </div>
            </div>
        </div>
    );
};

export default Reports;
