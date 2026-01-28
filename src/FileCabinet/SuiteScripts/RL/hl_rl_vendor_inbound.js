/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/https', 'N/log', 'N/search', 'N/record', 'N/error'],
    /**
 * @param{https} https
 * @param{log} log
 * @param{search} search
 */
    (https, log, search, record, ERR) => {
        /**
         * Defines the function that is executed when a GET request is sent to a RESTlet.
         * @param {Object} requestParams - Parameters from HTTP request URL; parameters passed as an Object (for all supported
         *     content types)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */





        /**
         * Defines the function that is executed when a POST request is sent to a RESTlet.
         * @param {string | Object} requestBody - The HTTP request body; request body is passed as a string when request
         *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
         *     the body must be a valid JSON)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        function manageError(etichetta, jsonPayload, payload_log) {
            var errorState = false
            if (!(etichetta in jsonPayload)) {
                errorState = true;
            }
            else {
                if (jsonPayload[etichetta] == "") {
                    errorState = true;
                }
            }
            if (errorState) {
                log.error("Non è presente o non è valorato " + etichetta + " id nel payload", jsonPayload);
                var data = {}
                data["externalid"] = "";
                data["internalid"] = "";
                data["error"] = {
                    "titolo": "Non è presente o non è valorato " + etichetta + " id nel payload",
                    "descrizione": jsonPayload
                }

                payload_log["custrecord_xxns_errore_titolo_vendor"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_vendor"] = JSON.stringify(data["error"]["descrizione"])

                //LOG Manage
                var logRecord = record.create({
                    type: "customrecord_hl_vendor_log",
                    isDynamic: true,
                })

                for (const [key, value] of Object.entries(payload_log)) {
                    logRecord.setValue({
                        fieldId: key,
                        value: value
                    })
                }
                var logId = logRecord.save();

                var resp = ERR.create({
                    name: 400,
                    message: data["error"]["titolo"],
                    notifyOff: true
                })
                throw resp.cause
            }
        }

        function raiseError(vendor, payload_log, errorString) {
            var responseError = []
            log.error(errorString);
            var data = {}
            data["externalid"] = "";
            data["internalid"] = "";
            data["error"] = {
                "titolo": errorString,
                "descrizione": vendor
            }
            responseError.push(data)

            payload_log["custrecord_xxns_errore_titolo_vendor"] = data["error"]["titolo"]
            payload_log["custrecord_xxns_errore_descr_vendor"] = JSON.stringify(data["error"]["descrizione"])

            //LOG Manage
            var logRecord = record.create({
                type: "customrecord_hl_vendor_log",
                isDynamic: true,
            })

            for (const [key, value] of Object.entries(payload_log)) {
                logRecord.setValue({
                    fieldId: key,
                    value: value
                })
            }
            var logId = logRecord.save();
            log.error("payload_log", payload_log)
            return JSON.stringify(responseError)
        }

        function findInternalIdByExternalId(recordType, externalId) {
            try {
                const s = search.create({
                    type: recordType,
                    filters: [
                        ['externalid', 'is', externalId]
                    ],
                    // non servono colonne: result.id è l'internalId
                    columns: []
                });

                const results = s.run().getRange({ start: 0, end: 1 });
                if (results && results.length > 0) {
                    // result.id è l’internalId del record
                    return Number(results[0].id);
                }
                return null;
            } catch (e) {
                log.error({ title: 'findInternalIdByExternalId error', details: e });
                return null;
            }
        }


        const post = (requestBody) => {


            var custrecord_esterni = {}
            var custrecord_esterni_list = ["customrecordxxxns_vendor_taxcode", "customrecord_nexil_numbflow"]


            var response = []

            log.debug("requestBody", requestBody);
            var payload_log = {
                "custrecord_xxns_payload_vendor": JSON.stringify(requestBody),
            }

            responseError = manageError("externalid", requestBody, payload_log)

            var externalId = requestBody["externalid"]
            payload_log["custrecord_xxns_externalid_vendor"] = externalId;

            const intId = findInternalIdByExternalId("vendor", externalId)


            try {



                let objRecord;
                let update = false;

                if (intId != null) {
                    objRecord = record.load({
                        type: 'vendor',
                        id: intId,
                        isDynamic: true
                    });
                    update = true;
                }
                else {
                    objRecord = record.create({
                        type: 'vendor',
                        isDynamic: true
                    });
                }

                var campiLineaNonGestiti = []
                var campiTestataNonGestiti = []

                for (const [key, value] of Object.entries(requestBody)) {

                    if (campiTestataNonGestiti.includes(key)) {
                        continue
                    }

                    if (custrecord_esterni_list.includes(key)) {
                        custrecord_esterni[key] = value
                        continue
                    }

                    if ((typeof value) == "object" && (value != null)) {
                        for (var z = 0; z < value.length; z++) {

                            log.debug("value[z]", value[z])

                            if (update == true) {
                                objRecord.selectLine({
                                    sublistId: key,
                                    line: 0
                                });
                            }
                            else {
                                objRecord.selectNewLine({
                                    sublistId: key
                                });
                            }


                            for (const [k, v] of Object.entries(value[z])) {

                                if ((typeof v) == "object" && (value != null)) {
                                    //TODO: manage update
                                    const subrec = objRecord.getCurrentSublistSubrecord({
                                        sublistId: key,
                                        fieldId: k
                                    });
                                    log.debug("subrec", subrec)
                                    for (const [kk, vv] of Object.entries(v)) {
                                        subrec.setValue({ fieldId: kk, value: vv, ignoreFieldChange: true });
                                    }

                                } else {

                                    if (campiLineaNonGestiti.includes(k)) {
                                        continue
                                    }

                                    objRecord.setCurrentSublistValue({
                                        sublistId: key,
                                        fieldId: k,
                                        value: v,
                                        ignoreFieldChange: true
                                    });
                                    log.debug("settato campo " + k + " con valore", v)
                                }
                            }

                            objRecord.commitLine({
                                sublistId: key
                            });
                        }
                    }


                    var chiave = key;
                    var valore = value;

                    objRecord.setValue({
                        fieldId: chiave,
                        value: valore
                    });
                    log.debug("settato campo di testata: " + chiave, valore)

                }
                log.debug("objRecord", objRecord)

                var id = objRecord.save({
                    ignoreMandatoryFields: true
                });
                log.debug("id vendor: ", id);

                //set custom record esterni
                if (update == false) {
                    for (const [key, value] of Object.entries(custrecord_esterni)) {
                        const rec = record.create({
                            type: key, // <-- tipo del record personalizzato
                            isDynamic: true,
                        });
                        log.debug("rec", rec)
                        var chiave = "custrecord_nexil_numbflow_vend"
                        if (key == "customrecordxxxns_vendor_taxcode") {
                            chiave = "custrecordxxxns_vendorname"
                        }
                        rec.setValue({
                            fieldId: chiave,
                            value: id
                        });
                        for (var z = 0; z < value.length; z++) {
                            for (const [k, v] of Object.entries(value[z])) {
                                rec.setValue({
                                    fieldId: k,
                                    value: v,
                                    ignoreFieldChange: true
                                });
                            }
                        }
                        log.debug("campi settati provo a salvare")
                        var id_rec_esterno = rec.save({
                        });
                        log.debug("salvato rec esterno per " + key, id_rec_esterno)
                    }
                }

                payload_log["custrecord_xxns_internalid_vendor"] = id

                var data = {}
                data["externalid"] = externalId;
                data["internalid"] = id;
                data["error"] = {
                    "titolo": "",
                    "descrizione": ""
                }

                response.push(data);
            } catch (e) {
                var data = {}
                var messageErr = ""
                data["externalid"] = externalId;
                data["internalid"] = "";


                if (e.message) {
                    log.error("error", e.message)
                    data["error"] = {
                        "titolo": e.message,
                        "descrizione": e
                    }
                    messageErr = e.message
                }
                else {
                    log.error("error", e)
                    data["error"] = {
                        "titolo": "",
                        "descrizione": e

                    }
                    messageErr = e;
                }

                payload_log["custrecord_xxns_errore_titolo_vendor"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_vendor"] = JSON.stringify(data["error"]["descrizione"])

                response.push(data)

                var logRecord = record.create({
                    type: "customrecord_hl_vendor_log",
                    isDynamic: true,
                })

                for (const [key, value] of Object.entries(payload_log)) {
                    logRecord.setValue({
                        fieldId: key,
                        value: value
                    })
                }
                var logId = logRecord.save();

                log.debug("payload_log", payload_log)
                log.debug("response", response)

                var resp = ERR.create({
                    name: 400,
                    message: messageErr,
                    notifyOff: true
                })
                throw resp.cause

            }
            var logRecord = record.create({
                type: "customrecord_hl_vendor_log",
                isDynamic: true,
            })


            for (const [key, value] of Object.entries(payload_log)) {
                logRecord.setValue({
                    fieldId: key,
                    value: value
                })
            }
            var logId = logRecord.save();

            log.debug("payload_log", payload_log)
            log.debug("response", response)
            return JSON.stringify(response)
        }

        return { post }

    });
