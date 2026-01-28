/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/task', 'N/record', 'N/runtime', 'N/search', './SS_MODULE', 'N/email', 'N/url'],
    /**
   * @param{log} log
   * @param{record} record
   * @param{runtime} runtime
   * @param{search} search
   * @param{task} task
   */
    (log, task, record, runtime, search, ss_module, email, url) => {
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

            // carico ss di testata
            var savedSearchHeaders = search.load({
                id: 'customsearchxxns_associa_journal_bill',
            })

            //count records di testata
            var searchResultCount = savedSearchHeaders.runPaged().count;
            log.debug("Record presenti: ", searchResultCount);
            if (searchResultCount == 0) {
                log.debug("Non sono presenti nuovi dati in staging")
            }

            var arrHeadersConFiltri = ss_module.ssResults('customsearchxxns_associa_journal_bill', []);

            return arrHeadersConFiltri;
        }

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
            try {
                var appliedtotransaction = JSON.parse(mapContext.value);
                var journalInternalId = appliedtotransaction[0].value
                //log.debug("journalInternalId", journalInternalId)
                var date_journal = appliedtotransaction[1].value;
                var dateParts_date_journal = date_journal.split("/");
                var datefinal_date_journal = new Date(dateParts_date_journal[2], dateParts_date_journal[1] - 1, dateParts_date_journal[0]);

                var giorno = datefinal_date_journal.getUTCDate();
                var mese = datefinal_date_journal.getUTCMonth(); // Mese corretto
                var anno = datefinal_date_journal.getUTCFullYear();

                var dataItaliana = `${giorno.toString().padStart(2, '0')}/${mese.toString().padStart(2, '0')}/${anno}`;
                var [giorno, mese, anno] = dataItaliana.split('/').map(Number);

                var primoGiornoMese = new Date(anno, mese, 1); // Mese corretto
                var ultimoGiornoMeseSuccessivo = new Date(anno, mese + 2, 0); // Mese corretto

                var primoGiornoMeseItaliana = `${primoGiornoMese.getDate().toString().padStart(2, '0')}/${(primoGiornoMese.getMonth() + 1).toString().padStart(2, '0')}/${primoGiornoMese.getFullYear()}`;
                var ultimoGiornoMeseSuccessivoItaliana = `${ultimoGiornoMeseSuccessivo.getDate().toString().padStart(2, '0')}/${(ultimoGiornoMeseSuccessivo.getMonth() + 1).toString().padStart(2, '0')}/${ultimoGiornoMeseSuccessivo.getFullYear()}`;

                //log.debug("primoGiornoMeseItaliana", primoGiornoMeseItaliana);
                //log.debug("ultimoGiornoMeseSuccessivoItaliana", ultimoGiornoMeseSuccessivoItaliana);
                var amount_journal = appliedtotransaction[2].value
                //log.debug("amount_journal", amount_journal)
                var internalid_vendor = appliedtotransaction[3].value
                //log.debug("internalid_vendor", internalid_vendor)
                var subsidiary = appliedtotransaction[4].value
                //log.debug("subsidiary", subsidiary)
                var location_journal = appliedtotransaction[5].value


                //log.debug("bill_associata", bill_associata)
                var account;
                if (subsidiary === '2') {
                    account = 549
                    // } else if (subsidiary === '9') {
                    //     account = 959
                    // } else if (subsidiary === '8') {
                    //     account = 966
                    // } else if (subsidiary === '10') {
                    //     account = 971
                } else {
                    account = 549
                }

                var fil = [

                    ["type", "anyof", "VendBill"],
                    "AND",
                    ["status", "anyof", "VendBill:A"],
                    "AND",
                    ["mainline", "is", "T"],
                    "AND",
                    ["custbody_nexil_numb_vendorbillrefdate", "within", primoGiornoMeseItaliana, ultimoGiornoMeseSuccessivoItaliana],
                    "AND",
                    ["createdfrom", "anyof", "@NONE@"],
                    "AND",
                    //["totalamount", "equalto", (amount_journal) * -1],
                    ["totalamount", "between", ((amount_journal) * -1) - 0.05, ((amount_journal) * -1) + 0.05],
                    // ["totalamount", "lessthanorequalto", (amount_journal - 0.05) * -1],
                    // "AND",
                    // ["totalamount", "greaterthanorequalto", (amount_journal + 0.05) * -1],
                    "AND",
                    ["subsidiary", "anyof", subsidiary],
                    // "AND",
                    // ["location", "anyof", location],
                    "AND",
                    ["name", "anyof", internalid_vendor]
                ]

                var filters = []
                var bill_associata = []
                if (appliedtotransaction[6].value != "" && appliedtotransaction[6].value != null) {

                    var internalidBill = appliedtotransaction[6].value
                    if (internalidBill.includes("B_")) {
                        log.debug("contiene la B", internalidBill)
                        //bill_associata.push(internalidBill.replace("B_", ""))
                        internalidBill = internalidBill.replace("B_", "")
                        filters.push(fil);
                        filters.push("OR")
                        filters.push(["custbody_nexil_elect_importedbill", "is", internalidBill])
                    }
                    else {
                        //internalidBill = appliedtotransaction[6].value
                        log.debug("non contiene la B", internalidBill)
                        bill_associata.push(internalidBill)
                        filters.push(fil);
                        filters.push("OR")
                        filters.push(["internalid", "anyof", bill_associata])
                    }
                }
                else {
                    filters = fil
                }

                log.debug("internalidBill", internalidBill)

                //se popolato campo di fattura associata

                var vendorbillSearchObj = search.create({
                    type: "vendorbill",
                    settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                    filters: filters,
                    columns: [
                        search.createColumn({
                            name: "internalid",
                            label: "Internal ID"
                        }),
                        search.createColumn({
                            name: "custbody_nexil_numb_vendorbillrefdate",
                            sort: search.Sort.ASC,
                            label: "Vendor Bill Reference Date"
                        }),
                        search.createColumn({
                            name: "location",
                            label: "Location"
                        }),
                        search.createColumn({
                            name: "totalamount",
                            label: "Amount"
                        }),
                        search.createColumn({
                            name: "taxtotal",
                            label: "TotaleImpostaFattura"
                        })
                    ]
                });

                var searchResultCount = vendorbillSearchObj.runPaged().count;
                log.debug("searchResultCount", searchResultCount)

                // return true;

                //var searchResult = vendorbillSearchObj.run().getRange({ start: 0, end: 1 });
                //log.debug("searchResult", searchResult)
                vendorbillSearchObj.run().each(function (result) {
                    var internalid_bill = result.getValue({
                        name: "internalid"
                    });
                    var date_bill = result.getValue({
                        name: "custbody_nexil_numb_vendorbillrefdate"
                    });
                    var location_bill = result.getValue({
                        name: "location"
                    });
                    var amount = result.getValue({
                        name: "totalamount"
                    });
                    var taxtotal = result.getValue({
                        name: "taxtotal"
                    });
                    log.debug("amount", amount)
                    log.debug("taxtotal", taxtotal)

                    //return true;
                    log.debug("internalid_bill", internalid_bill);
                    if (internalid_bill) {
                        log.debug("location_journal", location_journal)
                        log.debug("location_bill", location_bill)
                        if (location_journal != location_bill) {
                            var rec_vendor_bill = record.load({
                                type: "vendorbill",
                                id: internalid_bill,
                                isDynamic: true
                            });
                            var location_bill = rec_vendor_bill.setValue({
                                fieldId: 'location',
                                value: location_journal
                            });
                            var idvendorbill = rec_vendor_bill.save({
                                enableSourcing: true,
                                ignoreMandatoryFields: true
                            });
                            log.debug("Ho aggiornato la vendor bill in quanto aveva una location diversa dalla journal ", idvendorbill)
                        }
                        var payment = record.load({
                            type: "vendorbill",
                            id: internalid_bill,
                            isDynamic: true
                        });

                        var recType = payment.getValue({
                            fieldId: 'type'
                        });

                        log.debug("recType", recType);

                        var originType = translateRecType(recType);

                        log.debug({
                            title: 'originType:',
                            details: originType
                        });

                        if (recType === 'vendbill') {
                            // log.debug("sono dentro alla creazione payment")
                            // ASSIGN PAYMENT:
                            var customerpayment = record.transform({
                                fromType: originType.originRec,
                                fromId: internalid_bill, // Not tranid but InternalId
                                toType: originType.trasformationRec,
                                isDynamic: true
                            });
                            customerpayment.setValue({ fieldId: 'account', value: account });
                            customerpayment.setValue({ fieldId: 'trandate', value: datefinal_date_journal });

                            // log.debug("journalentrySearchObj",journalentrySearchObj)

                            var lineAp = customerpayment.findSublistLineWithValue({
                                sublistId: 'apply',
                                fieldId: 'doc',
                                value: internalid_bill
                            });

                            log.debug("internalid_bill fattura", internalid_bill);

                            // log.debug("lineAp", lineAp)

                            if (lineAp !== -1) {
                                customerpayment.selectLine({
                                    sublistId: 'apply',
                                    line: lineAp
                                });

                                log.debug("lineAp", lineAp);

                                customerpayment.setCurrentSublistValue({
                                    sublistId: 'apply',
                                    fieldId: 'apply',
                                    value: true
                                });

                                var newAmount = (amount_journal) * -1
                                if (newAmount > amount) {
                                    newAmount = amount;
                                }
                                customerpayment.setCurrentSublistValue({
                                    sublistId: 'apply',
                                    fieldId: 'amount',
                                    value: newAmount
                                });

                                log.debug("amount_journal fattura", (amount_journal) * -1);

                                customerpayment.commitLine({
                                    sublistId: 'apply'
                                });
                            }

                            // Join the JE:
                            let lineJE = customerpayment.findSublistLineWithValue({
                                sublistId: originType.sublistJE,
                                fieldId: 'doc',
                                value: journalInternalId
                            });

                            log.debug("journalInternalId journal", journalInternalId);

                            // log.debug("lineJE", lineJE)

                            if (lineJE !== -1) {
                                customerpayment.selectLine({
                                    sublistId: originType.sublistJE,
                                    line: lineJE
                                });

                                log.debug("lineJE", lineJE);

                                customerpayment.setCurrentSublistValue({
                                    sublistId: originType.sublistJE,
                                    fieldId: 'apply',
                                    value: true
                                });

                                var newAmount = amount_journal
                                if ((newAmount * -1) > amount) {
                                    newAmount = amount * (-1);
                                }
                                customerpayment.setCurrentSublistValue({
                                    sublistId: originType.sublistJE,
                                    fieldId: 'amount',
                                    value: newAmount
                                });


                                log.debug("amount_journal journal", amount_journal);

                                customerpayment.commitLine({
                                    sublistId: originType.sublistJE
                                });
                            }



                            var recjournal = record.load({
                                type: 'journalentry',
                                id: journalInternalId,
                                isDynamic: true
                            });

                            // Popola il campo body
                            recjournal.setValue({
                                fieldId: 'custbodyxxns_scrittura_applicata',
                                value: true
                            });

                            var lineCount = recjournal.getLineCount({ sublistId: 'line' });

                            for (var i = 0; i < lineCount; i++) {
                                recjournal.selectLine({ sublistId: 'line', line: i });

                                var debitValue = recjournal.getCurrentSublistValue({
                                    sublistId: 'line',
                                    fieldId: 'debit'
                                });

                                log.debug("debitValue", debitValue)

                                // Se il campo debit è valorizzato (non null e > 0)
                                if (debitValue && debitValue != 0) {
                                    var result = Math.abs((debitValue / parseFloat(amount)) * parseFloat(taxtotal)) || 0;
                                    // Arrotonda e forza a 2 decimali
                                    var resultFormatted = result.toFixed(2);
                                    log.debug("custcolxxns_iva_app", resultFormatted)
                                    recjournal.setCurrentSublistValue({
                                        sublistId: 'line',
                                        fieldId: 'custcolxxns_iva_app',
                                        value: resultFormatted
                                    });

                                    recjournal.commitLine({ sublistId: 'line' });
                                    break; // se ti serve solo la prima riga con debit, altrimenti rimuovi questo break
                                } else {
                                    recjournal.commitLine({ sublistId: 'line' });
                                }
                            }

                            // Salva il record aggiornato
                            var idjournal = recjournal.save({
                                enableSourcing: true,
                                ignoreMandatoryFields: true
                            });

                            log.debug("Ho aggiornato la journal con id: ", idjournal)

                            var cpId = customerpayment.save({
                                enableSourcing: true,
                                ignoreMandatoryFields: true
                            });
                            log.debug("cpId", cpId);

                            // var cpId = customerpayment.save({
                            //     enableSourcing: true,
                            //     ignoreMandatoryFields: true
                            // });
                            // log.debug("cpId", cpId);
                        }
                        // var ritenuta = verificaRitenutaDacconto(internalid_bill)
                        // log.debug("ritenuta", ritenuta)
                        // if (ritenuta === true) {
                        //     var dateString_trandate = date_bill;
                        //     var dateParts_trandate = dateString_trandate.split("/");
                        //     var datefinal_trandate = new Date(dateParts_trandate[2], dateParts_trandate[1] - 1, dateParts_trandate[0]);
                        //     var stDdate = datefinal_trandate.getFullYear() + '-' + ((datefinal_trandate.getMonth() < 10) ? '0' : '') +
                        //         (datefinal_trandate.getMonth() + 1) + '-' + ((datefinal_trandate.getDate() < 10) ? '0' : '') + datefinal_trandate.getDate();
                        //     var baseUrl = 'https://' + url.resolveDomain({
                        //         hostType: url.HostType.APPLICATION,
                        //         accountId: runtime.accountId
                        //     });
                        //     var transactionSearchObj = search.create({
                        //         type: "transaction",
                        //         settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                        //         filters:
                        //             [
                        //                 ["type", "anyof", "VendCred", "VendBill"],
                        //                 "AND",
                        //                 ["internalid", "anyof", internalid_bill],
                        //                 "AND",
                        //                 ["mainline", "is", "T"]
                        //             ],
                        //         columns:
                        //             [
                        //                 search.createColumn({ name: "postingperiod", label: "Period" }),
                        //                 search.createColumn({ name: "account", label: "Account" }),
                        //                 search.createColumn({ name: "subsidiary", label: "Subsidiary" }),
                        //                 search.createColumn({ name: "amount", label: "Amount" })
                        //             ]
                        //     });
                        //     transactionSearchObj.run().each(function (result) {
                        //         var postingperiod = result.getValue({
                        //             name: "postingperiod",
                        //         })
                        //         var account = result.getValue({
                        //             name: "account",
                        //         })
                        //         var subsidiary = result.getValue({
                        //             name: "subsidiary",
                        //         })
                        //         var amount = result.getValue({
                        //             name: "amount",
                        //         })
                        //         var template = {
                        //             paymentId: "0",
                        //             paymentRefNo: "",
                        //             type: "vendorpayment",
                        //             nexus: "1",
                        //             subsidiary: subsidiary,
                        //             account: account,
                        //             postingPeriod: postingperiod,
                        //             currency: "1",
                        //             exchangeRate: "1.00",
                        //             paymentAmount: 0,
                        //             mode: "create",
                        //             appliedLines: {},
                        //             user: 7475,
                        //             baseUrl: baseUrl,
                        //             tranDate: stDdate
                        //         };

                        //         template.appliedLines[internalid_bill] = { //billid
                        //             id: internalid_bill, //bill id
                        //             refNum: "",
                        //             paidAmount: parseFloat(amount_journal),
                        //             discountAmount: 0,
                        //             dueAmount: amount,
                        //         };
                        //         template.appliedLines[journalInternalId] = { //billid
                        //             id: journalInternalId, //bill id
                        //             refNum: "",
                        //             paidAmount: parseFloat(amount_journal),
                        //             discountAmount: 0,
                        //             dueAmount: amount,
                        //         };

                        //         log.debug('template', template);

                        //         var wJob = record.create({
                        //             type: 'customrecord_wtax_job'
                        //         });
                        //         wJob.setValue('custrecord_wtax_job_applied_lines', [internalid_bill, journalInternalId]);
                        //         wJob.setValue('custrecord_wtax_job_input_data', JSON.stringify(template));
                        //         wJob.setValue('custrecord_wtax_job_processor', 'WTax.WTaxOnPaymentProcessor');
                        //         wJob.setValue('custrecord_wtax_job_record_id', '0');
                        //         wJob.setValue('custrecord_wtax_job_record_type', 'vendorpayment');
                        //         wJob.setValue('custrecord_wtax_job_status', 'pending');

                        //         wJob.save();
                        //         log.debug("wJob", wJob)
                        //     })
                        // }
                    }
                });
            } catch (e) {
                log.debug(e.title, e.message);
            }
        } // END IF RECtYPE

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
        const reduce = (reduceContext) => { }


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
        const summarize = (summary) => {

            log.debug('Summary Time', 'Total Seconds: ' + summary.seconds);
            log.debug('Summary Usage', 'Total Usage: ' + summary.usage);
            log.debug('Summary Yields', 'Total Yields: ' + summary.yields);

            log.debug('Input Summary: ', JSON.stringify(summary.inputSummary));
            log.debug('Map Summary: ', JSON.stringify(summary.mapSummary));
            log.debug('Reduce Summary: ', JSON.stringify(summary.reduceSummary));

            // var t = task.create({
            //     scriptId: 'customscript_wtax_job_processor',
            //     taskType: task.TaskType.SCHEDULED_SCRIPT
            // });
            // t.submit();
            // log.debug("t", t)

            // var mrTask = task.create({
            //     taskType: task.TaskType.MAP_REDUCE,
            //     scriptId: "customscript_fsb_associa_project_bu_bill",
            //     deploymentId: "customdeploy_fsb_associa_project_bu_bill"
            // });

            // // Submit the map/reduce task
            // mrTask.submit();
            // log.debug("mrTask", mrTask);

        }

        return { getInputData, map, reduce, summarize }

        function translateRecType(recTypeCode) {
            var res = {
                originRec: '',
                trasformationRec: '',
                sublistJE: '',
                sublistSelf: ''
            };
            if (recTypeCode === 'vendbill') {
                res.originRec = record.Type.VENDOR_BILL;
                res.trasformationRec = record.Type.VENDOR_PAYMENT;
                res.sublistJE = 'apply';
            }
            if (recTypeCode === 'custcred') {
                res.originRec = record.Type.CREDIT_MEMO;
                res.trasformationRec = record.Type.CASH_REFUND;
                res.sublistJE = 'apply';
                res.sublistSelf = 'credit';
            }
            if (recTypeCode === 'vendcred') {
                res.originRec = record.Type.VENDOR_CREDIT;
                res.sublistJE = 'apply';
                res.sublistSelf = 'apply';
            }
            if (recTypeCode === 'custinvc') {
                res.originRec = record.Type.INVOICE;
                res.trasformationRec = record.Type.CUSTOMER_PAYMENT;
                res.sublistJE = 'credit';
            }
            return res;
        }

    });