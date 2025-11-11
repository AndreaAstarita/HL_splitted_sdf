/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/search', 'N/record', 'N/runtime', './../../MODULE/SS_MODULE_V4'/*, './../../../LIBRARIES/viesapi-javascript-client-1.2.6/lib/viesapiclient'*/],
    /**
     * @param {log} log
     */
    (log, search, record, runtime, ss_module, /*VIESAPI*/) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */
        const getInputData = (inputContext) => {
            // Cancello tutti i record dall'esecuzione degli script precedenti
            try {
                // Search for all log records
                const logSearch = search.create({
                    type: 'customrecord_logs_hl_mr_flag_inv_cm',
                    filters: [],
                    columns: ['internalid']
                });

                let deletedCount = 0;

                logSearch.run().each((result) => {
                    try {
                        record.delete({
                            type: 'customrecord_logs_hl_mr_flag_inv_cm',
                            id: result.getValue('internalid')
                        });
                        deletedCount++;
                    } catch (deleteError) {
                        log.error('Error deleting record ' + result.getValue('internalid'), deleteError);
                    }
                    return true; // Continue processing the next record
                });

                log.audit('Records deleted', `Successfully deleted ${deletedCount} records`);
            } catch (e) {
                log.error('Errore nella cancellazione dei record di Log', e);
                // throw e;
            }

            // Comincio lo script con le SS di riferimento
            var scriptObj = runtime.getCurrentScript();
            log.debug('SS di riferimento ITA: ' + scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm' }));
            var ssRefIta = scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm' });
            log.debug('SS di riferimento UE: ' + scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_eu' }));
            var ssRefUe = scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_eu' });
            log.debug('SS di riferimento EXTRAUE: ' + scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_extraeu' }));
            var ssRefExtraUe = scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_extraeu' });
            // var mySearch = search.load({
            //     id: ssRefIta
            // });
            // // Serve solo per verificare la saved Search:
            // var searchResultCount = mySearch.runPaged().count;
            // log.debug('Search Invoice result count', searchResultCount);
            // mySearch.run().each(function (result) {
            //     log.debug({
            //         title: 'result: ',
            //         details: result
            //     });
            //     // Access result columns
            //     var internalId = result.getValue({
            //         name: 'internalid',
            //         summary: search.Summary.GROUP
            //     });
            //     var recordType = result.getValue({
            //         name: 'recordtype',
            //         summary: search.Summary.GROUP
            //     });
            //     // Log or process the results as needed
            //     log.debug({
            //         title: 'Search Result',
            //         details: 'Internal ID: ' + internalId + ', record type: ' + recordType
            //     });

            //     // Return true to continue processing the next result
            //     return true;
            // });

            var resIta = ss_module.ssResults(ssRefIta, []);
            var resUe = ss_module.ssResults(ssRefUe, []);
            var resExtraUe = ss_module.ssResults(ssRefExtraUe, []);
            const resTot = resIta.concat(resUe, resExtraUe);
            log.debug('resTot.count', resTot.length);
            log.debug('resTot', resTot);
            var idPre = '';
            var resTotGroup = [];
            // var lineElement = {};
            var lineArr = [];
            // Ciclo sui risultati della SS
            for (var i = 0; i < resTot.length; i++) {
                log.debug('ciclo for di resTot: ' + i);
                if (resTot.length === 1) {
                    log.debug('un solo record');
                    // Nell'ultimo record devo caricare anche l'ultima linea
                    lineArr.push(
                        {
                            'Line Unique Key': resTot[i].find(oI => oI['label'] === 'Line Unique Key').value,
                            'Market ID': resTot[i].find(oI => oI['label'] === 'Market ID').value,
                            'Stampa Desc': resTot[i].find(oI => oI['label'] === 'Stampa Desc').value,
                            'EN - Item Desc': resTot[i].find(oI => oI['label'] === 'EN - Item Desc').value,
                            'IT - Item Desc': resTot[i].find(oI => oI['label'] === 'IT - Item Desc').value,
                            'DE - Item Desc': resTot[i].find(oI => oI['label'] === 'DE - Item Desc').value,
                            'Start Date': resTot[i].find(oI => oI['label'] === 'Start Date').value,
                            'End Date': resTot[i].find(oI => oI['label'] === 'End Date').value,
                            'Item Class': resTot[i].find(oI => oI['label'] === 'Item Class').value,
                            'Desc Structure': resTot[i].find(oI => oI['label'] === 'Desc Structure').value,
                            'Desc Room': resTot[i].find(oI => oI['label'] === 'Desc Room').value,
                            'Desc Detail ITA': resTot[i].find(oI => oI['label'] === 'Desc Detail ITA').value,
                            'Desc Detail DE': resTot[i].find(oI => oI['label'] === 'Desc Detail DE').value,
                            'Desc Detail ENG': resTot[i].find(oI => oI['label'] === 'Desc Detail ENG').value,
                        }
                    );
                    resTotGroup.push([
                        resTot[i].find(oI => oI['label'] === 'INTERNAL ID'),
                        resTot[i].find(oI => oI['label'] === 'TYPE'),
                        resTot[i].find(oI => oI['label'] === 'Numbering Flow ID'),
                        resTot[i].find(oI => oI['label'] === 'Num. Sequence ID'),
                        resTot[i].find(oI => oI['label'] === 'Tipo DOC ID'),
                        resTot[i].find(oI => oI['label'] === 'Num Transaction Flow ID'),
                        resTot[i].find(oI => oI['label'] === 'Tax is exempt'),
                        resTot[i].find(oI => oI['label'] === 'Importo'),
                        // resTot[i].find(oI => oI['label'] === 'Item Class'),
                        resTot[i].find(oI => oI['label'] === 'Customer Language'),
                        // resTot[i].find(oI => oI['label'] === 'EN - Item Desc'),
                        // resTot[i].find(oI => oI['label'] === 'IT - Item Desc'),
                        // resTot[i].find(oI => oI['label'] === 'DE - Item Desc'),
                        // resTot[i].find(oI => oI['label'] === 'Stampa Desc'),
                        // resTot[i].find(oI => oI['label'] === 'Start Date'),
                        // resTot[i].find(oI => oI['label'] === 'End Date'),
                        resTot[i].find(oI => oI['label'] === 'Company Bank ID'),
                        resTot[i].find(oI => oI['label'] === 'Payment Method ID'),
                        resTot[i].find(oI => oI['label'] === 'Force Renum'),
                        { 'items': lineArr }
                    ]);
                } else if (i === 0) {
                    log.debug('prima iterazione');
                    idPre = resTot[i].find(oI => oI['label'] === 'INTERNAL ID').value[0].value;
                    lineArr.push(
                        {
                            'Line Unique Key': resTot[i].find(oI => oI['label'] === 'Line Unique Key').value,
                            'Market ID': resTot[i].find(oI => oI['label'] === 'Market ID').value,
                            'Stampa Desc': resTot[i].find(oI => oI['label'] === 'Stampa Desc').value,
                            'EN - Item Desc': resTot[i].find(oI => oI['label'] === 'EN - Item Desc').value,
                            'IT - Item Desc': resTot[i].find(oI => oI['label'] === 'IT - Item Desc').value,
                            'DE - Item Desc': resTot[i].find(oI => oI['label'] === 'DE - Item Desc').value,
                            'Start Date': resTot[i].find(oI => oI['label'] === 'Start Date').value,
                            'End Date': resTot[i].find(oI => oI['label'] === 'End Date').value,
                            'Item Class': resTot[i].find(oI => oI['label'] === 'Item Class').value,
                            'Desc Structure': resTot[i].find(oI => oI['label'] === 'Desc Structure').value,
                            'Desc Room': resTot[i].find(oI => oI['label'] === 'Desc Room').value,
                            'Desc Detail ITA': resTot[i].find(oI => oI['label'] === 'Desc Detail ITA').value,
                            'Desc Detail DE': resTot[i].find(oI => oI['label'] === 'Desc Detail DE').value,
                            'Desc Detail ENG': resTot[i].find(oI => oI['label'] === 'Desc Detail ENG').value
                        }
                    );
                    log.debug('lineArr', lineArr);
                } else if (
                    idPre === resTot[i].find(oI => oI['label'] === 'INTERNAL ID').value[0].value
                ) {
                    log.debug('stesso ID', 'Line Unique ID: ' + resTot[i].find(oI => oI['label'] === 'Line Unique Key').value);
                    log.debug('stesso ID', 'Internal ID: ' + resTot[i].find(oI => oI['label'] === 'INTERNAL ID').value[0].value);

                    lineArr.push(
                        {
                            'Line Unique Key': resTot[i].find(oI => oI['label'] === 'Line Unique Key').value,
                            'Market ID': resTot[i].find(oI => oI['label'] === 'Market ID').value,
                            'Stampa Desc': resTot[i].find(oI => oI['label'] === 'Stampa Desc').value,
                            'EN - Item Desc': resTot[i].find(oI => oI['label'] === 'EN - Item Desc').value,
                            'IT - Item Desc': resTot[i].find(oI => oI['label'] === 'IT - Item Desc').value,
                            'DE - Item Desc': resTot[i].find(oI => oI['label'] === 'DE - Item Desc').value,
                            'Start Date': resTot[i].find(oI => oI['label'] === 'Start Date').value,
                            'End Date': resTot[i].find(oI => oI['label'] === 'End Date').value,
                            'Item Class': resTot[i].find(oI => oI['label'] === 'Item Class').value,
                            'Desc Structure': resTot[i].find(oI => oI['label'] === 'Desc Structure').value,
                            'Desc Room': resTot[i].find(oI => oI['label'] === 'Desc Room').value,
                            'Desc Detail ITA': resTot[i].find(oI => oI['label'] === 'Desc Detail ITA').value,
                            'Desc Detail DE': resTot[i].find(oI => oI['label'] === 'Desc Detail DE').value,
                            'Desc Detail ENG': resTot[i].find(oI => oI['label'] === 'Desc Detail ENG').value,
                        }
                    );
                    log.debug('lineArr', lineArr);
                    if (i === (resTot.length - 1)) {
                        log.debug('LAST RECORD');
                        resTotGroup.push([
                            resTot[i].find(oI => oI['label'] === 'INTERNAL ID'),
                            resTot[i].find(oI => oI['label'] === 'TYPE'),
                            resTot[i].find(oI => oI['label'] === 'Numbering Flow ID'),
                            resTot[i].find(oI => oI['label'] === 'Num. Sequence ID'),
                            resTot[i].find(oI => oI['label'] === 'Tipo DOC ID'),
                            resTot[i].find(oI => oI['label'] === 'Num Transaction Flow ID'),
                            resTot[i].find(oI => oI['label'] === 'Tax is exempt'),
                            resTot[i].find(oI => oI['label'] === 'Importo'),
                            // resTot[i].find(oI => oI['label'] === 'Item Class'),
                            resTot[i].find(oI => oI['label'] === 'Customer Language'),
                            // resTot[i].find(oI => oI['label'] === 'EN - Item Desc'),
                            // resTot[i].find(oI => oI['label'] === 'IT - Item Desc'),
                            // resTot[i].find(oI => oI['label'] === 'DE - Item Desc'),
                            // // resTot[i].find(oI => oI['label'] === 'Stampa Desc'),
                            // resTot[i].find(oI => oI['label'] === 'Start Date'),
                            // resTot[i].find(oI => oI['label'] === 'End Date'),
                            resTot[i].find(oI => oI['label'] === 'Company Bank ID'),
                            resTot[i].find(oI => oI['label'] === 'Payment Method ID'),
                            resTot[i].find(oI => oI['label'] === 'Force Renum'),
                            { 'items': lineArr }
                        ]);
                    }

                } else if (idPre !== resTot[i].find(oI => oI['label'] === 'INTERNAL ID').value[0].value) {
                    log.debug('else[' + i + ']',
                        idPre + ' ==>>> ' + resTot[i].find(oI => oI['label'] === 'INTERNAL ID').value[0].value
                    );
                    resTotGroup.push([
                        resTot[i - 1].find(oI => oI['label'] === 'INTERNAL ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'TYPE'),
                        resTot[i - 1].find(oI => oI['label'] === 'Numbering Flow ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'Num. Sequence ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'Tipo DOC ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'Num Transaction Flow ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'Tax is exempt'),
                        resTot[i - 1].find(oI => oI['label'] === 'Importo'),
                        // resTot[i - 1].find(oI => oI['label'] === 'Item Class'),
                        resTot[i - 1].find(oI => oI['label'] === 'Customer Language'),
                        // resTot[i - 1].find(oI => oI['label'] === 'EN - Item Desc'),
                        // resTot[i - 1].find(oI => oI['label'] === 'IT - Item Desc'),
                        // resTot[i - 1].find(oI => oI['label'] === 'DE - Item Desc'),
                        // // resTot[i - 1].find(oI => oI['label'] === 'Stampa Desc'),
                        // resTot[i - 1].find(oI => oI['label'] === 'Start Date'),
                        // resTot[i - 1].find(oI => oI['label'] === 'End Date'),
                        resTot[i - 1].find(oI => oI['label'] === 'Company Bank ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'Payment Method ID'),
                        resTot[i - 1].find(oI => oI['label'] === 'Force Renum'),
                        { 'items': lineArr }


                        // {
                        //     name: "custcolxxns_data_competenza_da",
                        //     label: "Anno Budget",
                        //     value: res[i].find(oI => oI['label'] === 'Anno Budget').value
                        // },
                        // {
                        //     name: "formulatext",
                        //     label: "Ufficio",
                        //     value: res[i].find(oI => oI['label'] === 'Ufficio').value
                        // },
                        // {
                        //     name: "importoMaggiore",
                        //     label: "Importo Maggiore",
                        //     value: importoMaggiore
                        // }
                    ]);

                    idPre = '';
                    idPre = resTot[i].find(oI => oI['label'] === 'INTERNAL ID').value[0].value;
                    lineArr = [];
                    lineArr.push(
                        {
                            'Line Unique Key': resTot[i].find(oI => oI['label'] === 'Line Unique Key').value,
                            'Market ID': resTot[i].find(oI => oI['label'] === 'Market ID').value,
                            'Stampa Desc': resTot[i].find(oI => oI['label'] === 'Stampa Desc').value,
                            'EN - Item Desc': resTot[i].find(oI => oI['label'] === 'EN - Item Desc').value,
                            'IT - Item Desc': resTot[i].find(oI => oI['label'] === 'IT - Item Desc').value,
                            'DE - Item Desc': resTot[i].find(oI => oI['label'] === 'DE - Item Desc').value,
                            'Start Date': resTot[i].find(oI => oI['label'] === 'Start Date').value,
                            'End Date': resTot[i].find(oI => oI['label'] === 'End Date').value,
                            'Item Class': resTot[i].find(oI => oI['label'] === 'Item Class').value,
                            'Desc Structure': resTot[i].find(oI => oI['label'] === 'Desc Structure').value,
                            'Desc Room': resTot[i].find(oI => oI['label'] === 'Desc Room').value,
                            'Desc Detail ITA': resTot[i].find(oI => oI['label'] === 'Desc Detail ITA').value,
                            'Desc Detail DE': resTot[i].find(oI => oI['label'] === 'Desc Detail DE').value,
                            'Desc Detail ENG': resTot[i].find(oI => oI['label'] === 'Desc Detail ENG').value,
                        }
                    );
                    // Nel caso sia l'ultimo record allora devo scriverlo, dopo aver scritto il precedente
                    if (i === (resTot.length - 1)) {
                        log.debug('LAST RECORD');
                        resTotGroup.push([
                            resTot[i].find(oI => oI['label'] === 'INTERNAL ID'),
                            resTot[i].find(oI => oI['label'] === 'TYPE'),
                            resTot[i].find(oI => oI['label'] === 'Numbering Flow ID'),
                            resTot[i].find(oI => oI['label'] === 'Num. Sequence ID'),
                            resTot[i].find(oI => oI['label'] === 'Tipo DOC ID'),
                            resTot[i].find(oI => oI['label'] === 'Num Transaction Flow ID'),
                            resTot[i].find(oI => oI['label'] === 'Tax is exempt'),
                            resTot[i].find(oI => oI['label'] === 'Importo'),
                            // resTot[i].find(oI => oI['label'] === 'Item Class'),
                            resTot[i].find(oI => oI['label'] === 'Customer Language'),
                            // resTot[i].find(oI => oI['label'] === 'EN - Item Desc'),
                            // resTot[i].find(oI => oI['label'] === 'IT - Item Desc'),
                            // resTot[i].find(oI => oI['label'] === 'DE - Item Desc'),
                            // // resTot[i].find(oI => oI['label'] === 'Stampa Desc'),
                            // resTot[i].find(oI => oI['label'] === 'Start Date'),
                            // resTot[i].find(oI => oI['label'] === 'End Date'),
                            resTot[i].find(oI => oI['label'] === 'Company Bank ID'),
                            resTot[i].find(oI => oI['label'] === 'Payment Method ID'),
                            resTot[i].find(oI => oI['label'] === 'Force Renum'),
                            { 'items': lineArr }
                        ]);
                    }
                } // CAso di ID diversi

            } // Fine ciclo risultati SS

            log.debug('resTotGroup', resTotGroup);


            // SS da utilizzare: customsearch_check_vat_inv_nc_header
            return resTotGroup;
        };

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialized errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */
        const map = (mapContext) => {
            log.debug({
                title: 'key:<br>value:',
                details: mapContext.key + '<br>' + mapContext.value
            });
            var scriptObj = runtime.getCurrentScript();
            log.debug('form Invoice: ' + scriptObj.getParameter({ name: 'custscript_hl_script_form_invoice' }));
            var formInvoice = scriptObj.getParameter({ name: 'custscript_hl_script_form_invoice' });
            log.debug('form Credi Memo: ' + scriptObj.getParameter({ name: 'custscript_hl_script_form_cm' }));
            var formCreditMemo = scriptObj.getParameter({ name: 'custscript_hl_script_form_cm' });
            log.debug('valore bollo: ' + scriptObj.getParameter({ name: 'custscript_val_bollo' }));
            var valoreBollo = scriptObj.getParameter({ name: 'custscript_val_bollo' });
            log.debug('importo per bollo: ' + scriptObj.getParameter({ name: 'custscript_importo_per_bollo' }));
            var importoPerBollo = scriptObj.getParameter({ name: 'custscript_importo_per_bollo' });


            var res = JSON.parse(mapContext.value);
            log.debug('res', res.find(oI => oI['label'] === 'INTERNAL ID'));
            var recId = res.find(oI => oI['label'] === 'INTERNAL ID').value[0].value;
            var recType = res.find(oI => oI['label'] === 'TYPE').value;
            log.debug('recId - recType', recId + ' - ' + recType);
            try {
                var rec = record.load({
                    type: recType,
                    id: recId,
                    isDynamic: true
                });
                log.debug('rec', rec);
                // ottengo il document number
                var docNum = rec.getValue({ fieldId: 'tranid' });
                log.debug('docNum', docNum);

                // Set department value
                if (recType === 'invoice') {
                    rec.setValue({ fieldId: 'customform', value: formInvoice });
                } else if (recType === 'creditmemo') {
                    rec.setValue({ fieldId: 'customform', value: formCreditMemo });
                }
                if (res.find(oI => oI['label'] === 'Numbering Flow ID').value !== '') {
                    rec.setValue({ fieldId: 'custbody_nexil_numb_flowref', value: res.find(oI => oI['label'] === 'Numbering Flow ID').value });
                }
                if (res.find(oI => oI['label'] === 'Num. Sequence ID').value !== '') {
                    rec.setValue({ fieldId: 'custbody_nexil_numb_seqref', value: res.find(oI => oI['label'] === 'Num. Sequence ID').value });
                }
                if (res.find(oI => oI['label'] === 'Tipo DOC ID').value !== '') {
                    rec.setValue({ fieldId: 'custbody_nexil_eleinv_doctype', value: res.find(oI => oI['label'] === 'Tipo DOC ID').value });
                }
                if (res.find(oI => oI['label'] === 'Num Transaction Flow ID').value !== '') {
                    rec.setValue({ fieldId: 'custbody_nexil_numb_ftxref', value: res.find(oI => oI['label'] === 'Num Transaction Flow ID').value });
                }
                if (res.find(oI => oI['label'] === 'Company Bank ID').value !== '') {
                    rec.setValue({ fieldId: 'custbody_nexil_ep_sale_companybank', value: res.find(oI => oI['label'] === 'Company Bank ID').value });
                }
                if (res.find(oI => oI['label'] === 'Payment Method ID').value !== '') {
                    rec.setValue({ fieldId: 'custbody_nexil_payment_method', value: res.find(oI => oI['label'] === 'Payment Method ID').value });
                }
                log.debug('Payment Method:', res.find(oI => oI['label'] === 'Payment Method ID'));
                log.debug('Company Bank ID:', res.find(oI => oI['label'] === 'Company Bank ID'));
                var numberFlowName = rec.getText({ fieldId: 'custbody_nexil_numb_flowref' });
                log.debug('numberFlowName:', numberFlowName);
                log.debug('prima degli items');
                // CONDIZIONE SULLO STACCO DEL PROTOCOLLO
                if (res.find(oI => oI['label'] === 'Force Renum').value === "") {
                    rec.setValue({ fieldId: 'custbody_nexil_numb_forcerenum', value: true });
                }

                rec.setValue({ fieldId: 'custbody_hl_da_elaborare', value: false });

                if ((res.find(oI => oI['label'] === 'Tax is exempt').value.toUpperCase() === 'EXEMPT') &&
                    (res.find(oI => oI['label'] === 'Importo').value > importoPerBollo)) {
                    rec.setValue({ fieldId: 'custbody_nexil_virtual_stamp', value: valoreBollo });
                }

                log.debug('Classe:', res.find(oI => oI['label'] === 'Item Class'));
                log.debug('Customer Language:', res.find(oI => oI['label'] === 'Customer Language'));


                // Loop for in lines "items"
                var items = res.find(oI => oI['items']).items;
                log.debug('items', items);
                // {
                //     items: [
                //        {
                //           "Line Unique Key": "31699",
                //           "Market ID": "4"
                //        },
                //        {
                //           "Line Unique Key": "31699",
                //           "Market ID": "4"
                //        }
                //     ]
                //  }

                for (var i = 0; i < items.length; i++) {
                    log.debug('items[' + i + ']', items[i]);

                    var lineNumber = rec.findSublistLineWithValue({
                        sublistId: 'item',  // or 'expense' or other sublist id
                        fieldId: 'lineuniquekey',    // the field you're searching for
                        value: items[i]['Line Unique Key']       // the value you're looking for
                    });

                    // If you need to edit the line after finding it, you must select it
                    if (lineNumber !== -1) {
                        rec.selectLine({
                            sublistId: 'item',
                            line: lineNumber
                        });
                        log.debug('Linea trovata!!', lineNumber);
                        log.debug('item cseg1:', items[i]['Market ID'])
                        rec.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'cseg1',
                            value: items[i]['Market ID'],
                        });
                        // Creazione del campo Descrizione, con la concatenazione della data.
                        log.debug('Stampa Desc:', items[i]['Stampa Desc']);
                        if (items[i]['Stampa Desc'] &&
                            items[i]['Stampa Desc'] === 'T') {
                            // if (['Connect', 'Pricing', 'PMS'].includes(res.find(oI => oI['label'] === 'Item Class').value[0].text)) {
                            log.debug('Descrizione trovata');
                            if (res.find(oI => oI['label'] === 'Customer Language').value[0].value === 'en_US') {
                                var campoDescrizione = "EN - Item Desc";
                                var descrizione = items[i][campoDescrizione] + ' from ' +
                                    items[i]['Start Date'] + ' to ' +
                                    items[i]['End Date'];
                            } else if (res.find(oI => oI['label'] === 'Customer Language').value[0].value === 'it_IT') {
                                var campoDescrizione = "IT - Item Desc";
                                var descrizione = items[i][campoDescrizione] + ' dal ' +
                                    items[i]['Start Date'] + ' al ' +
                                    items[i]['End Date'];
                            } else if (res.find(oI => oI['label'] === 'Customer Language').value[0].value === 'de_DE') {
                                var campoDescrizione = "DE - Item Desc";
                                var descrizione = items[i][campoDescrizione] + ' vom ' +
                                    items[i]['Start Date'] + ' bis ' +
                                    items[i]['End Date'];
                            }

                            log.debug('Descrizione:', descrizione);
                            rec.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'description',
                                value: descrizione,
                            });
                        }



                        // Creazione del campo [HL] - Desc detail Inv Print, con la concatenazione di struttura e numero di stanza.
                        // Simile alla descrizione precedente
                        // LA condizione è la stessa della descrizione??
                        if (items[i]['Stampa Desc'] &&
                            items[i]['Stampa Desc'] === 'T') {
                            // if (['Connect', 'Pricing', 'PMS'].includes(res.find(oI => oI['label'] === 'Item Class').value[0].text)) {
                            log.debug('Descrizione trovata');
                            if (res.find(oI => oI['label'] === 'Customer Language').value[0].value === 'en_US') {
                                var campoDescrizione = "EN - Item Desc";
                                var descDetailPrint = 'Ref: '+items[i]['Desc Structure']+
                                                    ' - Hotel X - Number of units: '+
                                                    items[i]['Desc Room'];
                            } else if (res.find(oI => oI['label'] === 'Customer Language').value[0].value === 'it_IT') {
                                var campoDescrizione = "IT - Item Desc";
                                var descDetailPrint = 'Ref: '+items[i]['Desc Structure']+
                                                    ' - Hotel X - Numero unità: '+
                                                    items[i]['Desc Room'];
                            } else if (res.find(oI => oI['label'] === 'Customer Language').value[0].value === 'de_DE') {
                                var campoDescrizione = "DE - Item Desc";
                                var descDetailPrint = 'Ref: '+items[i]['Desc Structure']+
                                                    ' - Hotel X - Anzahl der Einheiten: '+
                                                    items[i]['Desc Room'];
                            }

                            log.debug('descDetailPrint:', descDetailPrint);
                            rec.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_hl_desc_inv_print',
                                value: descDetailPrint,
                            });
                        }
                        // Fine creazione campo [HL] - Desc detail Inv Print

                        // rec.setCurrentSublistValue({
                        //     sublistId: 'item',
                        //     fieldId: 'cseg1',
                        //     value: res.find(oI => oI['label'] === 'Market ID').value,
                        // });

                        rec.commitLine({
                            sublistId: 'item'
                        });
                    } else {
                        log.debug('Linea non trovata!!', lineNumber);
                        var esito = 'KO';
                        var errCode = 'LINEA NON TROVATA';
                        var errDescr = 'Il valore del campo "lineuniquekey" non corrisponde a nessuna linea del record.';
                        var errLineCode = 'Linea 145';
                    }
                }



                // var nItems = rec.getLineCount({ sublistId: 'item' });
                // // Nel caso la SS sia per linea avrò anche il campo di linea, poi vedo...
                // // Set values for each sublist item
                // for (var i = 0; i < nItems; i++) {
                //     rec.selectLine({
                //         sublistId: 'item',
                //         line: i
                //     });
                //     log.debug({
                //         title: 'sto analizzando la linea:',
                //         details: i
                //     });
                //     // Tento di parametrizzare i valori in base alla SS.
                //     // rec.setCurrentSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'department',
                //     //     value: (res.find(oI => oI['label'] === 'Department ID')) ? res.find(oI => oI['label'] === 'Department ID').value : ''
                //     // });
                //     rec.setCurrentSublistValue({
                //         sublistId: 'item',
                //         fieldId: 'cseg1',
                //         value: res.find(oI => oI['label'] === 'Market ID').value,
                //     });
                //     // rec.setCurrentSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'cseg_hl_plan',
                //     //     value: 1,
                //     // });
                //     // rec.setCurrentSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'cseg_hl_freq',
                //     //     value: 2,
                //     // });

                //     rec.commitLine({
                //         sublistId: 'item',
                //         ignoreRecalc: true,
                //     });


                //     // rec.setSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'department',
                //     //     line: i,
                //     //     value: 3
                //     // });
                //     // rec.setSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'cseg1',
                //     //     line: i,
                //     //     value: 1
                //     // });
                //     // rec.setSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'cseg_hl_plan',
                //     //     line: i,
                //     //     value: 1
                //     // });
                //     // rec.setSublistValue({
                //     //     sublistId: 'item',
                //     //     fieldId: 'cseg_hl_freq',
                //     //     line: i,
                //     //     value: 2
                //     // });
                // }
                // flag che indica l'avvenuta elaborazione del record: 
                // da mettere alla fine di ogni operazione per evitare che venga flaggato e vada in errore nei passaggi successivi.

                rec.save();
                log.debug('Record aggiornato con successo:', recId);
                if (!esito) {
                    var esito = 'OK';
                    var errCode = '';
                    var errDescr = '';
                    var errLineCode = '';
                }
            } catch (e) {
                var esito = 'KO';
                log.error('errore aggiornamento record:', e);
                var errCode = e.name;
                var errDescr = e.message;
                var errLineCode = e.stack[0].split('/SuiteScripts/HL/Update_campi_invoice_credit_memo/MR/')[1].replace(')', '')

            }

            if (esito === 'KO') {
                // Creo il record nel record type di errore:
                var recLog = record.create({
                    type: 'customrecord_logs_hl_mr_flag_inv_cm',
                    isDynamic: true
                });
                log.debug('carico il recLog', recLog);
                // Set values for the record fields
                recLog.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_recid', value: recId });
                recLog.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_docnum', value: docNum });
                recLog.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_esito', value: esito });
                recLog.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_date', value: new Date() });
                recLog.setValue({ fieldId: 'custrecord_numbering_flow', value: numberFlowName });

                recLog.setValue({ fieldId: 'custrecord_error_code', value: errCode });
                recLog.setValue({ fieldId: 'custrecord_error_description', value: errDescr });
                recLog.setValue({ fieldId: 'custrecord_line_of_error', value: errLineCode });
                recLog.setValue({ fieldId: 'custrecord_hl_transaction_link', value: recId });
                log.debug('campo data del Log: ', recLog.getValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_date' }));
                var idRecLog = recLog.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });
                log.debug('salvo il recLog:', idRecLog);
                // enableSourcing: true,
                // ignoreMandatoryFields: true
            } // Creazione dei record di errore
        };

        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialized errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => {

        };

        /**
         * Defines the function that is executed when the summarize entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialized keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summaryContext) => {

        };

        return {
            getInputData,
            map,
            reduce,
            summarize
        };
    });
