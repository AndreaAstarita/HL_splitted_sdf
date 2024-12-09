/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/https', 'N/encode', 'N/runtime', 'N/search', 'N/record'], 
    function(https, encode, runtime, search, record) {

    const getInputData = () => {
        // Search for invoices that need to be sent to SmartPricing
        const invoiceSearch = search.create({
            type: search.Type.INVOICE,
            filters: [
                ['mainline', 'is', 'T'],
                'AND',
                ['status', 'noneof', ['VoidBill', 'NotPosted']],
                'AND',
                ['custbody_sent_to_smartpricing', 'is', 'F']  // Custom field to track sent status
            ],
            columns: [
                'tranid',
                'internalid',
                'status',
                'custbody_chargebee_invoice_id'  // Custom field for Chargebee ID
            ]
        });

        return invoiceSearch;
    };

    const map = (context) => {
        try {
            const searchResult = JSON.parse(context.value);
            const invoiceId = searchResult.values.internalid[0].value;
            
            // Get PDF URL
            const invoiceFile = search.lookupFields({
                type: search.Type.INVOICE,
                id: invoiceId,
                columns: ['custbody_invoice_pdf_url']  // Custom field for PDF URL
            });

            const data = {
                id: invoiceId,
                chargebeeId: searchResult.values.custbody_chargebee_invoice_id,
                pdfUrl: invoiceFile.custbody_invoice_pdf_url
            };
            
            // Make API call to SmartPricing
            const response = makeApiCall(data);
            
            context.write({
                key: invoiceId,
                value: response.body
            });
        } catch (e) {
            log.error({
                title: 'Error in map',
                details: 'Invoice ID: ' + invoiceId + ', Error: ' + e.message
            });
        }
    };

    const reduce = (context) => {
        try {
            const response = JSON.parse(context.values[0]);
            const invoiceId = context.key;
            
            if (response.success) {
                // Update invoice to mark as sent
                record.submitFields({
                    type: record.Type.INVOICE,
                    id: invoiceId,
                    values: {
                        'custbody_sent_to_smartpricing': true,
                        'custbody_smartpricing_last_sync': new Date()
                    }
                });
            }
        } catch (e) {
            log.error({
                title: 'Error in reduce',
                details: 'Invoice ID: ' + context.key + ', Error: ' + e.message
            });
        }
    };

    const summarize = (context) => {
        log.audit({
            title: 'SmartPricing Invoice Sync Summary',
            details: 'Total processed: ' + context.inputSummary.total + 
                    ', With errors: ' + context.inputSummary.error
        });
    };

    const makeApiCall = (invoiceData) => {
        const API_URL = 'https://gateway-api.smartpricing.it/path/da/definire';
        
        // TODO: Store credentials securely and retrieve them
        const credentials = '';
        const authHeader = 'Basic ' + credentials;

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': authHeader
        };

        const payload = {
            chargebee_invoice_id: '',
            netsuite_invoice_id: invoiceData.id || '',
            netsuite_invoice_pdf_url: invoiceData.pdfUrl || ''
        };

        try {
            const response = https.post({
                url: API_URL,
                headers: headers,
                body: JSON.stringify(payload)
            });

            return response;
        } catch (e) {
            log.error('API Call Error', e);
            throw e;
        }
    };

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    };
});