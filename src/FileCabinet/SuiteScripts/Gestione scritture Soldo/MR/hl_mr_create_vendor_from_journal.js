/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/record', 'N/runtime', 'N/search', 'N/task', './SS_MODULE'],
    /**
 * @param{log} log
 * @param{record} record
 * @param{runtime} runtime
 * @param{search} search
 */
    (log, record, runtime, search, task, ss_module) => {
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

        //non leggere da commento ma da quelli creati da martino

        const getInputData = (inputContext) => {

            // carico ss di rec
            var savedSearchjournal = search.load({
                id: 'customsearchxxns_crea_fornitore',
            })

            // creazione filtri sulla ss di rec
            // var filters = savedSearchxml.filters;
            // filters.push(
            //     search.createFilter({
            //         name: 'custrecord_xxns_fde_stato',
            //         operator: 'is',
            //         values: 'CONFERMATO'
            //     })
            // )
            // savedSearchxml.filters = filters;

            //count records di rec
            var searchResultCount = savedSearchjournal.runPaged().count;
            log.debug("Record presenti: ", searchResultCount);

            var arrjourrnal = ss_module.ssResults('customsearchxxns_crea_fornitore', []);

            return arrjourrnal;
        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialixed errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */

        //per goni linea d'ordine e linea di fattura associata, estraiamo tutti i dati necessari
        const map = (mapContext) => {
            // try {
            var rec = JSON.parse(mapContext.value);
            log.debug("rec", rec)
            //var memo = rec[5].value;
            var fornitore = rec[5].value;
            log.debug("fornitore", fornitore)
            var subsidiary = rec[2].value;
            log.debug("subsidiary", subsidiary)
            var internal_id_journal = rec[0].value;
            var line_id = rec[1].value;
            log.debug("line_id", line_id)
            // var business_line = rec[15].value;
            // log.debug("business_line", business_line);
            // var rif_budget = rec[18].value;
            // log.debug("rif_budget", rif_budget);
            // var business_unit = rec[19].value;
            // log.debug("business_unit", business_unit);
            //var name_vendor_split = EstraiStringaVendorName(memo);
            var name_vendor_split = rec[3].value;
            log.debug("name_vendor_split", name_vendor_split)

            var name_vendor_split_caps = name_vendor_split.toUpperCase();
            // log.debug("name_vendor_split_caps", name_vendor_split_caps)
            //var partita_iva_split = EstraiStringaPartitaIva(memo);
            var partita_iva_split = rec[4].value;
            log.debug("partita_iva_split", partita_iva_split)
            partita_iva_split.replace(/ /g, '');
            // sonoPrimeDueLettere(partita_iva_split)
            // log.debug("partita_iva_split", partita_iva_split)
            // log.debug("partita_iva_split.length", partita_iva_split.length)
            // var partita_iva_split_sub = partita_iva_split.substring(0, 2)
            // partita_iva_split_sub.toUpperCase();
            // log.debug("partita_iva_split_sub", partita_iva_split_sub)
            if (sonoPrimeDueLettere(partita_iva_split) === true) {
                partita_iva_split.toUpperCase()
            } else {
                partita_iva_split = 'IT' + partita_iva_split
            }
            log.debug("partita_iva_split", partita_iva_split)
            var vendorSearchObj = search.create({
                type: "vendor",
                filters:
                    [
                        // ["entityid", "is", name_vendor_split_caps],
                        // "AND",
                        ["vatregnumber", "is", partita_iva_split],
                        // "AND",
                        // ["subsidiary", "is", subsidiary]
                    ],
                columns:
                    [
                        search.createColumn({
                            name: "internalid"
                        }),
                    ]
            });
            var searchResult = vendorSearchObj.run().getRange({
                start: 0,
                end: 1
            });
            var searchResultCount = vendorSearchObj.runPaged().count;
            log.debug("Record presenti: ", searchResultCount);

            if (searchResultCount > 0) {
                log.debug("partita iva già presente")
                var id = record.submitFields({
                    type: "journalentry",
                    id: internal_id_journal,
                    values: {
                        custbodywth_fornitore_esistente: true
                    },
                    options: {
                        enableSourcing: false,
                        ignoreMandatoryFields: true
                    }
                });
                log.debug("settato campo custbodywth_fornitore_esistente a true", id)
                return true;
            }
            var rec_vendor = record.create({
                type: "vendor",
                isDynamic: true
            });
            rec_vendor.setValue({
                fieldId: "companyname",
                value: name_vendor_split_caps
            })
            rec_vendor.setValue({
                fieldId: "subsidiary",
                value: subsidiary
            })
            rec_vendor.setValue({
                fieldId: "vatregnumber",
                value: partita_iva_split
            })
            rec_vendor.setCurrentSublistValue({
                sublistId: 'addressbook',
                fieldId: "defaultbilling",
                value: true
            })
            rec_vendor.setCurrentSublistValue({
                sublistId: 'addressbook',
                fieldId: "country_initialvalue",
                value: "IT"
            })
            rec_vendor.setCurrentSublistValue({
                sublistId: 'addressbook',
                fieldId: "addressee_initialvalue",
                value: name_vendor_split_caps
            })
            rec_vendor.setCurrentSublistValue({
                sublistId: 'addressbook',
                fieldId: "label",
                value: "Indirizzo Fittizio"
            })
            rec_vendor.setCurrentSublistValue({
                sublistId: 'addressbook',
                fieldId: "addressbookaddress_text",
                value: "Indirizzo Fittizio"
            })
            rec_vendor.commitLine({
                sublistId: 'addressbook'
            });
            var idvendor = rec_vendor.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            var systemSubsidiaries = getSystemSubsidiaries();
            // log.debug("systemSubsidiaries", systemSubsidiaries)
            systemSubsidiaries.forEach(function (subsidiary) {
                // log.debug("subsidiary",subsidiary)
                addSubsidiaryToVendor(idvendor, subsidiary);
            });
            log.debug("Ho creato il vendor con id: ", idvendor)
            var recjournal = record.load({
                type: 'journalentry',
                id: internal_id_journal,
                isDynamic: true,
            });
            var lineApply = recjournal.findSublistLineWithValue({
                sublistId: 'line',
                fieldId: 'line',
                value: line_id
            });
            log.debug("lineApply", lineApply)
            recjournal.selectLine({
                sublistId: 'line',
                line: lineApply
            });
            recjournal.setCurrentSublistValue({
                sublistId: 'line',
                fieldId: 'taxcode',
                value: null,
            });
            // recjournal.setCurrentSublistValue({
            //     sublistId: 'line',
            //     fieldId: 'class',
            //     value: business_line,
            // });
            // recjournal.setCurrentSublistValue({
            //     sublistId: 'line',
            //     fieldId: 'location',
            //     value: business_unit,
            // });
            // recjournal.setCurrentSublistValue({
            //     sublistId: 'line',
            //     fieldId: 'custcolxxns_fsb_riferimentobudget',
            //     value: rif_budget,
            // });
            recjournal.setCurrentSublistValue({
                sublistId: 'line',
                fieldId: 'entity',
                value: idvendor,
            });
            recjournal.commitLine({
                sublistId: 'line'
            });
            var idjournal = recjournal.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            log.debug("Ho aggiornato la journal con id: ", idjournal)

            // } catch (e) { log.debug(e.title, e.message) }
        }

        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialixed errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => { }


        /**
         * Defines the function that is executed when the summarixe entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialixed keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summary) => {

            log.debug('Summary Time', 'Total Seconds: ' + summary.seconds);
            log.debug('Summary Usage', 'Total Usage: ' + summary.usage);
            log.debug('Summary Yields', 'Total Yields: ' + summary.yields);

            log.debug('Input Summary: ', JSON.stringify(summary.inputSummary));
            log.debug('Map Summary: ', JSON.stringify(summary.mapSummary));
            log.debug('Reduce Summary: ', JSON.stringify(summary.reduceSummary));
        }

        return { getInputData, map, reduce, summarize }

        function EstraiStringaVendorName(input) {
            const carattereIniziale = '#';
            const carattereFinale = '#';

            const startIndex = input.indexOf(carattereIniziale);
            const endIndex = input.indexOf(carattereFinale, startIndex + 1);

            if (startIndex !== -1 && endIndex !== -1 && startIndex < endIndex) {
                return input.substring(startIndex + 1, endIndex);
            } else {
                log.debug("Stringa non trovata tra i caratteri '#'.");
            }
        }
        function EstraiStringaPartitaIva(input) {
            const carattereIniziale = '|';
            const carattereFinale = '|';

            const startIndex = input.indexOf(carattereIniziale);
            const endIndex = input.indexOf(carattereFinale, startIndex + 1);

            if (startIndex !== -1 && endIndex !== -1 && startIndex < endIndex) {
                return input.substring(startIndex + 1, endIndex);
            } else {
                log.debug("Stringa non trovata tra i caratteri '|'.");
            }
        }

        function sonoPrimeDueLettere(stringa) {
            // Utilizza un'espressione regolare per controllare se i primi due caratteri sono lettere
            return /^[A-Za-z]{2}/.test(stringa);
        }

        function getVendorSubsidiaries(internal_id_vendor) {
            var subsidiaries = [];
            var vendorRecord = record.load({
                type: record.Type.VENDOR,
                id: internal_id_vendor
            });

            var numLines = vendorRecord.getLineCount({ sublistId: 'submachine' });
            for (var i = 0; i < numLines; i++) {
                subsidiaries.push(vendorRecord.getSublistValue({
                    sublistId: 'submachine',
                    fieldId: 'subsidiary',
                    line: i
                }));
            }

            return subsidiaries;
        }

        function getSystemSubsidiaries() {
            var array_subsidiary = [
                2,
                6,
                7
            ]

            return array_subsidiary;
        }

        function addSubsidiaryToVendor(internal_id_vendor, subsidiary) {
            var vendorRecord = record.load({
                type: record.Type.VENDOR,
                id: internal_id_vendor,
                isDynamic: true
            });

            // Assicurati che la subsidiary non sia già presente
            var isSubsidiaryPresent = false;
            var numLines = vendorRecord.getLineCount({ sublistId: 'submachine' });
            for (var i = 0; i < numLines; i++) {
                var currentSubsidiary = vendorRecord.getSublistValue({
                    sublistId: 'submachine',
                    fieldId: 'subsidiary',
                    line: i
                });

                if (currentSubsidiary == subsidiary) {
                    isSubsidiaryPresent = true;
                    // log.debug("isSubsidiaryPresent",isSubsidiaryPresent)
                    break;
                }
            }

            // Se la subsidiary non è presente, aggiungila
            if (!isSubsidiaryPresent) {
                vendorRecord.selectNewLine({
                    sublistId: 'submachine'
                });

                vendorRecord.setCurrentSublistValue({
                    sublistId: 'submachine',
                    fieldId: 'subsidiary',
                    value: subsidiary
                });

                vendorRecord.commitLine({
                    sublistId: 'submachine'
                });

                vendorRecord.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });

                log.debug("Subsidiary aggiunta al vendor con id: ", subsidiary);
            } else {
                log.debug("La subsidiary è già presente per il vendor con id: ", internal_id_vendor);
            }
        }

    });
