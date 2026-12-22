import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  WidthType,
  ShadingType,
} from 'docx';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export interface ReportData {
  title: string;
  documentName?: string;
  author?: string;
  summary?: string;
  requirements?: Array<{
    code: string;
    description: string;
    type: string;
    priority: string;
    status?: string;
  }>;
  testCases?: Array<{
    tc_code: string;
    scenario: string;
    preconditions?: string;
    steps?: string | string[];
    expected_result: string;
    priority: string;
    test_type: string;
    status?: string;
  }>;
  traceability?: Array<{
    requirement_code: string;
    tc_code: string;
    acceptance_criteria?: string;
    status: string;
  }>;
  risks?: Array<{
    id: string;
    description: string;
    severity: string;
    mitigation: string;
  }>;
  roiStats?: {
    totalHoursSaved: number;
    financialSavings: number;
    avgGainPct: number;
  };
}

/**
 * Gera relatório em formato PDF utilizando PDFKit com design corporativo
 */
export async function generatePdfReport(data: ReportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 50,
        size: 'A4',
        info: {
          Title: data.title,
          Author: data.author || 'QA Copilot Analyzer',
          Subject: 'Relatório Técnico de Engenharia de QA',
        },
      });

      const buffers: Buffer[] = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // Cores do tema corporativo
      const primaryColor = '#1E3A8A'; // Azul marinho
      const secondaryColor = '#0284C7'; // Azul ciano
      const textColor = '#1F2937'; // Cinza escuro
      const lightBg = '#F3F4F6';

      // CABEÇALHO DO DOCUMENTO
      doc
        .rect(0, 0, 595.28, 90)
        .fill(primaryColor);

      doc
        .fillColor('#FFFFFF')
        .fontSize(20)
        .font('Helvetica-Bold')
        .text('QA COPILOT ANALYZER', 50, 25);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text('Relatório Consolidado de Análise de Requisitos e Artefatos de Teste', 50, 50);

      const emitDate = format(new Date(), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: ptBR });
      doc
        .fontSize(8)
        .text(`Gerado em: ${emitDate}`, 380, 50, { align: 'right' });

      doc.y = 110;
      doc.fillColor(textColor);

      // TÍTULO DO RELATÓRIO
      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .fillColor(primaryColor)
        .text(data.title, 50, doc.y);

      doc.moveDown(0.5);

      // METADADOS
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#4B5563')
        .text(`Documento Base: ${data.documentName || 'Especificação Geral'}`)
        .text(`Responsável / Autor: ${data.author || 'QA Lead'}`);

      doc.moveDown(1);
      doc.strokeColor('#E5E7EB').lineWidth(1).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1);

      // 1. RESUMO EXECUTIVO
      if (data.summary) {
        doc
          .fontSize(13)
          .font('Helvetica-Bold')
          .fillColor(secondaryColor)
          .text('1. RESUMO EXECUTIVO DA ANÁLISE');

        doc.moveDown(0.5);

        doc
          .rect(50, doc.y, 495, 65)
          .fill(lightBg)
          .strokeColor('#D1D5DB')
          .stroke();

        doc
          .fontSize(9.5)
          .font('Helvetica')
          .fillColor(textColor)
          .text(data.summary, 60, doc.y - 58, {
            width: 475,
            align: 'justify',
            lineGap: 2,
          });

        doc.y += 20;
        doc.moveDown(1);
      }

      // 2. REQUISITOS EXTRAÍDOS
      if (data.requirements && data.requirements.length > 0) {
        doc
          .fontSize(13)
          .font('Helvetica-Bold')
          .fillColor(secondaryColor)
          .text('2. ESPECIFICAÇÃO DE REQUISITOS MAPEADOS');

        doc.moveDown(0.5);

        for (const req of data.requirements) {
          if (doc.y > 700) doc.addPage();

          doc
            .fontSize(10)
            .font('Helvetica-Bold')
            .fillColor(primaryColor)
            .text(`[${req.code}] - ${req.type} (Prioridade: ${req.priority})`);

          doc
            .fontSize(9)
            .font('Helvetica')
            .fillColor(textColor)
            .text(req.description, { width: 495, lineGap: 1 });

          doc.moveDown(0.5);
        }
        doc.moveDown(1);
      }

      // 3. CASOS DE TESTE GERADOS
      if (data.testCases && data.testCases.length > 0) {
        if (doc.y > 650) doc.addPage();

        doc
          .fontSize(13)
          .font('Helvetica-Bold')
          .fillColor(secondaryColor)
          .text('3. CASOS DE TESTE E COBERTURA');

        doc.moveDown(0.5);

        for (const tc of data.testCases) {
          if (doc.y > 680) doc.addPage();

          doc
            .fontSize(10)
            .font('Helvetica-Bold')
            .fillColor('#0F766E')
            .text(`${tc.tc_code} - ${tc.scenario}`);

          doc
            .fontSize(8.5)
            .font('Helvetica')
            .fillColor('#374151')
            .text(`Tipo: ${tc.test_type} | Prioridade: ${tc.priority} | Status: ${tc.status || 'Ativo'}`);

          if (tc.preconditions) {
            doc.text(`Pré-condições: ${tc.preconditions}`);
          }

          const stepsText = Array.isArray(tc.steps)
            ? tc.steps.join(' -> ')
            : typeof tc.steps === 'string'
            ? tc.steps
            : '';

          if (stepsText) {
            doc.text(`Passos: ${stepsText}`, { width: 495 });
          }

          doc
            .font('Helvetica-Bold')
            .text(`Resultado Esperado: `, { continued: true })
            .font('Helvetica')
            .text(tc.expected_result, { width: 495 });

          doc.moveDown(0.6);
        }
        doc.moveDown(1);
      }

      // 4. RISCOS DE QUALIDADE
      if (data.risks && data.risks.length > 0) {
        if (doc.y > 650) doc.addPage();

        doc
          .fontSize(13)
          .font('Helvetica-Bold')
          .fillColor(secondaryColor)
          .text('4. MATRIZ DE RISCOS E MITIGAÇÕES DE QA');

        doc.moveDown(0.5);

        for (const rsk of data.risks) {
          if (doc.y > 700) doc.addPage();

          doc
            .fontSize(9.5)
            .font('Helvetica-Bold')
            .fillColor('#B91C1C')
            .text(`[${rsk.id}] Severidade: ${rsk.severity}`);

          doc
            .fontSize(9)
            .font('Helvetica')
            .fillColor(textColor)
            .text(`Risco: ${rsk.description}`)
            .text(`Mitigação Recomendada: ${rsk.mitigation}`, { width: 495 });

          doc.moveDown(0.5);
        }
      }

      // RODAPÉ COM NÚMERO DE PÁGINAS
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc
          .fontSize(8)
          .font('Helvetica')
          .fillColor('#9CA3AF')
          .text(
            `QA Copilot Analyzer • Confidencial • Página ${i + 1} de ${range.count}`,
            50,
            800,
            { align: 'center', width: 495 }
          );
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Gera relatório em planilha Excel estilizada com múltiplas abas via ExcelJS
 */
export async function generateExcelReport(data: ReportData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'QA Copilot Analyzer';
  workbook.created = new Date();

  const headerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: '1E3A8A' },
  };

  const headerFont: Partial<ExcelJS.Font> = {
    color: { argb: 'FFFFFF' },
    bold: true,
    size: 11,
  };

  // ABA 1: VISÃO GERAL
  const wsOverview = workbook.addWorksheet('Visão Geral');
  wsOverview.columns = [
    { header: 'Métrica / Parâmetro', key: 'key', width: 35 },
    { header: 'Detalhes / Valor', key: 'value', width: 65 },
  ];
  wsOverview.getRow(1).font = headerFont;
  wsOverview.getRow(1).fill = headerFill;

  wsOverview.addRow({ key: 'Título do Relatório', value: data.title });
  wsOverview.addRow({ key: 'Documento Analisado', value: data.documentName || 'Geral' });
  wsOverview.addRow({ key: 'Data de Emissão', value: format(new Date(), 'dd/MM/yyyy HH:mm:ss') });
  wsOverview.addRow({ key: 'Autor / Responsável', value: data.author || 'QA Lead' });
  wsOverview.addRow({ key: 'Total de Requisitos Mapeados', value: data.requirements?.length || 0 });
  wsOverview.addRow({ key: 'Total de Casos de Teste', value: data.testCases?.length || 0 });
  wsOverview.addRow({ key: 'Total de Riscos Levantados', value: data.risks?.length || 0 });

  if (data.summary) {
    wsOverview.addRow({ key: 'Resumo Executivo', value: data.summary });
  }

  // ABA 2: REQUISITOS
  if (data.requirements && data.requirements.length > 0) {
    const wsReq = workbook.addWorksheet('Requisitos');
    wsReq.columns = [
      { header: 'Código', key: 'code', width: 16 },
      { header: 'Tipo', key: 'type', width: 18 },
      { header: 'Prioridade', key: 'priority', width: 14 },
      { header: 'Descrição do Requisito', key: 'description', width: 60 },
      { header: 'Status', key: 'status', width: 15 },
    ];
    wsReq.getRow(1).font = headerFont;
    wsReq.getRow(1).fill = headerFill;

    for (const r of data.requirements) {
      wsReq.addRow({
        code: r.code,
        type: r.type,
        priority: r.priority,
        description: r.description,
        status: r.status || 'Ativo',
      });
    }
  }

  // ABA 3: CASOS DE TESTE
  if (data.testCases && data.testCases.length > 0) {
    const wsTc = workbook.addWorksheet('Casos de Teste');
    wsTc.columns = [
      { header: 'Código', key: 'tc_code', width: 18 },
      { header: 'Cenário', key: 'scenario', width: 35 },
      { header: 'Tipo', key: 'test_type', width: 16 },
      { header: 'Prioridade', key: 'priority', width: 14 },
      { header: 'Pré-condições', key: 'preconditions', width: 30 },
      { header: 'Passos de Execução', key: 'steps', width: 45 },
      { header: 'Resultado Esperado', key: 'expected_result', width: 35 },
      { header: 'Status', key: 'status', width: 14 },
    ];
    wsTc.getRow(1).font = headerFont;
    wsTc.getRow(1).fill = headerFill;

    for (const tc of data.testCases) {
      const stepsStr = Array.isArray(tc.steps)
        ? tc.steps.join(' \n')
        : typeof tc.steps === 'string'
        ? tc.steps
        : '';

      wsTc.addRow({
        tc_code: tc.tc_code,
        scenario: tc.scenario,
        test_type: tc.test_type,
        priority: tc.priority,
        preconditions: tc.preconditions || 'N/A',
        steps: stepsStr,
        expected_result: tc.expected_result,
        status: tc.status || 'Pronto',
      });
    }
  }

  // ABA 4: RASTREABILIDADE
  if (data.traceability && data.traceability.length > 0) {
    const wsTrace = workbook.addWorksheet('Rastreabilidade');
    wsTrace.columns = [
      { header: 'Requisito', key: 'req_code', width: 18 },
      { header: 'Caso de Teste', key: 'tc_code', width: 20 },
      { header: 'Critério de Aceitação', key: 'acceptance_criteria', width: 50 },
      { header: 'Status da Cobertura', key: 'status', width: 18 },
    ];
    wsTrace.getRow(1).font = headerFont;
    wsTrace.getRow(1).fill = headerFill;

    for (const t of data.traceability) {
      wsTrace.addRow({
        req_code: t.requirement_code,
        tc_code: t.tc_code,
        acceptance_criteria: t.acceptance_criteria || 'Conforme especificado',
        status: t.status,
      });
    }
  }

  // ABA 5: RISCOS E AMBIGUIDADES
  if (data.risks && data.risks.length > 0) {
    const wsRisks = workbook.addWorksheet('Riscos');
    wsRisks.columns = [
      { header: 'ID', key: 'id', width: 15 },
      { header: 'Severidade', key: 'severity', width: 15 },
      { header: 'Descrição do Risco', key: 'description', width: 50 },
      { header: 'Mitigação Recomendada', key: 'mitigation', width: 50 },
    ];
    wsRisks.getRow(1).font = headerFont;
    wsRisks.getRow(1).fill = headerFill;

    for (const rsk of data.risks) {
      wsRisks.addRow({
        id: rsk.id,
        severity: rsk.severity,
        description: rsk.description,
        mitigation: rsk.mitigation,
      });
    }
  }

  const uint8 = await workbook.xlsx.writeBuffer();
  return Buffer.from(uint8);
}

/**
 * Gera documento Word (.docx) estruturado profissionalmente via docx
 */
export async function generateWordReport(data: ReportData): Promise<Buffer> {
  const children: any[] = [];

  // Título Principal
  children.push(
    new Paragraph({
      text: data.title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    })
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `Documento: ${data.documentName || 'Especificação do Sistema'} | Emissão: ${format(new Date(), 'dd/MM/yyyy')}`,
          italics: true,
          color: '555555',
        }),
      ],
      spacing: { after: 400 },
    })
  );

  // 1. Resumo
  if (data.summary) {
    children.push(
      new Paragraph({
        text: '1. Resumo Executivo',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 300, after: 150 },
      })
    );

    children.push(
      new Paragraph({
        text: data.summary,
        spacing: { after: 300 },
      })
    );
  }

  // 2. Requisitos em Tabela
  if (data.requirements && data.requirements.length > 0) {
    children.push(
      new Paragraph({
        text: '2. Tabela de Requisitos',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 300, after: 150 },
      })
    );

    const tableRows = [
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: 'Código', bold: true, color: 'FFFFFF' })] })],
            shading: { fill: '1E3A8A', type: ShadingType.CLEAR },
            width: { size: 20, type: WidthType.PERCENTAGE },
          }),
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: 'Tipo', bold: true, color: 'FFFFFF' })] })],
            shading: { fill: '1E3A8A', type: ShadingType.CLEAR },
            width: { size: 15, type: WidthType.PERCENTAGE },
          }),
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: 'Prioridade', bold: true, color: 'FFFFFF' })] })],
            shading: { fill: '1E3A8A', type: ShadingType.CLEAR },
            width: { size: 15, type: WidthType.PERCENTAGE },
          }),
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: 'Descrição', bold: true, color: 'FFFFFF' })] })],
            shading: { fill: '1E3A8A', type: ShadingType.CLEAR },
            width: { size: 50, type: WidthType.PERCENTAGE },
          }),
        ],
      }),
    ];

    for (const req of data.requirements) {
      tableRows.push(
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(req.code)] }),
            new TableCell({ children: [new Paragraph(req.type)] }),
            new TableCell({ children: [new Paragraph(req.priority)] }),
            new TableCell({ children: [new Paragraph(req.description)] }),
          ],
        })
      );
    }

    children.push(
      new Table({
        rows: tableRows,
        width: { size: 100, type: WidthType.PERCENTAGE },
      })
    );
  }

  // 3. Casos de Teste
  if (data.testCases && data.testCases.length > 0) {
    children.push(
      new Paragraph({
        text: '3. Casos de Teste Estruturados',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 150 },
      })
    );

    for (const tc of data.testCases) {
      children.push(
        new Paragraph({
          text: `${tc.tc_code}: ${tc.scenario}`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 80 },
        })
      );

      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Tipo de Teste: ', bold: true }),
            new TextRun(tc.test_type),
            new TextRun({ text: ' | Prioridade: ', bold: true }),
            new TextRun(tc.priority),
          ],
          spacing: { after: 80 },
        })
      );

      if (tc.preconditions) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: 'Pré-condições: ', bold: true }),
              new TextRun(tc.preconditions),
            ],
            spacing: { after: 80 },
          })
        );
      }

      const stepsStr = Array.isArray(tc.steps) ? tc.steps.join(' -> ') : tc.steps || '';
      if (stepsStr) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: 'Passos: ', bold: true }),
              new TextRun(stepsStr),
            ],
            spacing: { after: 80 },
          })
        );
      }

      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Resultado Esperado: ', bold: true }),
            new TextRun(tc.expected_result),
          ],
          spacing: { after: 200 },
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}

/**
 * Gera relatório PDF consolidado de Evidências de Produtividade
 */
export async function generateEvidencePdf(evidenceList: any[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 40,
        size: 'A4',
      });

      const buffers: Buffer[] = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // Top banner
      doc
        .rect(0, 0, 595.28, 80)
        .fill('#0F172A');

      doc
        .fillColor('#FFFFFF')
        .fontSize(18)
        .font('Helvetica-Bold')
        .text('QA COPILOT - RELATÓRIO DE EVIDÊNCIAS DE PRODUTIVIDADE', 40, 25);

      doc
        .fontSize(9)
        .font('Helvetica')
        .text('Demonstrativo de Ganho Operacional, Horas Economizadas e Aceleração de QA', 40, 50);

      doc.y = 100;
      doc.fillColor('#1E293B');

      // Resumo de métricas
      let totalManualHours = 0;
      let totalAiHours = 0;
      for (const ev of evidenceList) {
        totalManualHours += (ev.manual_time_min || 0) / 60;
        totalAiHours += (ev.ai_time_min || 0) / 60;
      }
      const totalSaved = Math.max(0, totalManualHours - totalAiHours);
      const overallGain = totalManualHours > 0 ? ((totalSaved / totalManualHours) * 100).toFixed(1) : '99.0';

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(`Total de Evidências Registradas: ${evidenceList.length}`);
      doc
        .fontSize(10)
        .font('Helvetica')
        .text(`Tempo Manual Estimado: ${totalManualHours.toFixed(1)} horas | Tempo de IA: ${totalAiHours.toFixed(2)} horas`)
        .text(`Tempo Efetivamente Economizado: ${totalSaved.toFixed(1)} horas (Ganho Médio: ${overallGain}%)`);

      doc.moveDown(1);
      doc.strokeColor('#CBD5E1').lineWidth(1).moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(1);

      // Tabela de registros
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#1E3A8A')
        .text('Histórico de Execuções e Ganhos Aferidos');

      doc.moveDown(0.5);

      for (const ev of evidenceList) {
        if (doc.y > 700) doc.addPage();

        doc
          .fontSize(9.5)
          .font('Helvetica-Bold')
          .fillColor('#0284C7')
          .text(`[#${ev.id}] ${ev.document_name} • ${ev.analysis_date || ''}`);

        doc
          .fontSize(8.5)
          .font('Helvetica')
          .fillColor('#334155')
          .text(`Manual: ${ev.manual_time_min} min | IA: ${ev.ai_time_min} min | Ganho: ${ev.productivity_gain_pct}%`)
          .text(`Resumo: ${ev.result_summary || 'Nenhum detalhe adicional informado'}`, { width: 515 });

        doc.moveDown(0.5);
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
