/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/search', 'N/log', 'N/file', 'N/record'], (search, log, file, record) => {

    // === getInputData: carica la saved search ===
    const getInputData = () => {
        try {
            const s = search.load({ id: 'customsearchwth_file_cabinet' });
            log.audit('MR:getInputData', 'Loaded saved search: customsearchwth_file_cabinet');
            return s;
        } catch (e) {
            log.error('MR:getInputData Error', e);
            throw e;
        }
    };

    // Utility: normalizza valori della search (supporta object {value,text} o string)
    function val(v) {
        if (v == null) return null;
        if (typeof v === 'object' && 'value' in v) return v.value;
        return v;
    }

    // === map: stampa il contenuto letto ===
    const map = (context) => {
        try {
            // context.value è una stringa JSON con {id, values:{...}}
            const row = JSON.parse(context.value);

            // Log grezzo dell’input (utile per debug)
            log.debug({
                title: 'map: raw row',
                details: context.value.length > 4000 ? '[raw>4k chars]' : context.value
            });

            // Proviamo a ottenere l'ID file (se è un record File)
            // In genere row.id è l’internalid del result; se non c’è, fallback su values.internalid.value
            const fileId = row.id || (row.values && val(row.values.internalid));

            // Alcuni metadati tipici di File Cabinet searches
            const name = row.values && (val(row.values.name) || val(row.values.fileName));
            // const folder = row.values && (val(row.values.folder) || val(row.values['folder.internalid']));
            // const fileTypeText = row.values && (row.values.filetype && (row.values.filetype.text || row.values.filetype));

            const jeId = name.split("_")[0];

            record.attach({
                record: { type: 'file', id: fileId },
                to: { type: record.Type.JOURNAL_ENTRY, id: jeId }
            });

            const f = file.load({ id: fileId });
            f.isOnline = true; // imposta 'Available without login' a true
            f.save();

            // Log sintetico della riga letta
            log.audit('map: result summary', {
                fileId,
                name,
                // folder,
                // fileTypeText,
                jeId
            });

        } catch (e) {
            log.error('map error', e);
        }
    };

    // === reduce: non necessario per "stampa", lasciamo stub ===
    const reduce = (context) => {
        // no-op
    };

    // === summarize: riepilogo errori e contatori ===
    const summarize = (summary) => {
        const stat = {
            inputSummary: {
                usage: summary.usage,
                concurrency: summary.concurrency,
                yields: summary.yields
            }
        };
        log.audit('summarize: stats', stat);

        if (summary.inputSummary.error) {
            log.error('summarize: input error', summary.inputSummary.error);
        }

        summary.mapSummary.errors.iterator().each((key, e) => {
            log.error('summarize: map error', { key, error: e });
            return true;
        });

        summary.reduceSummary.errors.iterator().each((key, e) => {
            log.error('summarize: reduce error', { key, error: e });
            return true;
        });
    };

    return { getInputData, map, reduce, summarize };
});
