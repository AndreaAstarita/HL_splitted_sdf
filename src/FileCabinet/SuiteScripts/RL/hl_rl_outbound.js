/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/log', 'N/record', 'N/recordContext', 'N/search', "N/task", "N/runtime", "./../MODULE/SS_MODULE_V4", 'N/error'],
    /**
   * @param{log} log
   * @param{record} record
   * @param{recordContext} recordContext
   * @param{search} search
   * @param{task} task
   * @param{runtime} runtime
   */
    (log, record, recordContext, search, task, runtime, SS_MODULE, ERR) => {
        /**
         * Defines the function that is executed when a GET request is sent to a RESTlet.
         * @param {Object} requestParams - Parameters from HTTP request URL; parameters passed as an Object (for all supported
         *     content types)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        const get = (requestParams) => {

        }

        //rows: risultato di compressOutput, keys: chiavi da usare per raggruppare in lista tutti gli altri campi che differiscono
        function groupByKeys(rows, keys) {
            const result = [];
            const map = {};

            for (const row of rows) {
                // creo chiave unica concatenando i campi chiave
                const key = keys.map(k => row[k]).join("|");

                if (!map[key]) {
                    map[key] = { ...row }; // prima volta → copio tutto
                    result.push(map[key]);
                } else {
                    const acc = map[key];
                    for (const field in row) {
                        if (keys.includes(field)) continue; // non toccare i campi chiave

                        const oldVal = acc[field];
                        const newVal = row[field];

                        if (oldVal === undefined) {
                            acc[field] = newVal;
                        } else if (Array.isArray(oldVal)) {
                            if (!oldVal.includes(newVal)) oldVal.push(newVal);
                        } else if (oldVal !== newVal) {
                            acc[field] = [oldVal, newVal].filter((v, i, a) => a.indexOf(v) === i); // dedup
                        }
                    }
                }
            }
            return result;
        }


        /**
         * Defines the function that is executed when a PUT request is sent to a RESTlet.
         * @param {string | Object} requestBody - The HTTP request body; request body are passed as a string when request
         *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
         *     the body must be a valid JSON)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        const put = (requestBody) => {

        }

        /**
         * Defines the function that is executed when a POST request is sent to a RESTlet.
         * @param {string | Object} requestBody - The HTTP request body; request body is passed as a string when request
         *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
         *     the body must be a valid JSON)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */

        const post = (requestBody) => {
            log.debug("requestBody", requestBody);

            try {
                if (!requestBody.recType) {
                    throw ERR.create({
                        name: "MISSING_REC_TYPE",
                        message: "The 'recType' parameter is required in the request body.",
                        cause: {
                            code: "Missing Parameter",
                            name: "MISSING_REC_TYPE",
                            message: "You must specify 'recType' in the request body.",
                            userFacing: true
                        },
                        notifyOff: true
                    });
                }


                var rectype = requestBody.recType;
                log.debug("rectype", rectype);


                ssTitle = rectype;
                log.debug("ssTitle", ssTitle);


                if (requestBody.filters) {
                    var filters = requestBody.filters;
                    log.debug("filters", filters);
                    // Versione con i filtri dinamici:
                    // if (filters.length != 0) {
                    var filtri = [];
                    for (var k in filters) {
                        // Singolo filtro:
                        log.debug({
                            title: k,
                            details: filters[k]
                        });
                        log.debug({
                            title: "operator",
                            details: filters[k].operator
                        });
                        var op = 'search.Operator.' + filters[k].operator;
                        // Costruzione filtro dinamico
                        filtri.push(search.createFilter({
                            name: filters[k].name,
                            operator: filters[k].operator,// Questo comando serve a convertire una stringa in istruzione JS: ESTREMAMENTE UTILE!
                            join: (filters[k].join ? filters[k].join : ""),

                            values: filters[k].value
                        })
                        );
                        log.debug({
                            title: "filtro " + k,
                            details: filtri[k]
                        });
                    }
                    // }

                } else {
                    log.debug("NON HO FILTRI DINAMICI");
                }


                if (requestBody.filters) {
                    var result = SS_MODULE.ssResults(rectype, filtri)
                } else {
                    var result = SS_MODULE.ssResults(rectype, [])
                }
                //log.debug("result", result);
                var resComp = SS_MODULE.compressOutput(result);
                var objSS = {};
                if (rectype == "customsearch_wth_integration_vendor") {
                    resComp = groupByKeys(resComp, ["Internal ID", "Subsidiary"])
                }


                // log.debug("Titolo SavedSearch", itemSearchObj);
                objSS[ssTitle] = resComp;

                if (rectype == "customsearch_wth_integration_vendor" || rectype == "customsearch_wth_integration_bills") {
                    if (("perPage" in requestBody) && ("page" in requestBody)) {
                        objSS = SS_MODULE.paginateResponse(objSS, { page: requestBody.page, perPage: requestBody.perPage })
                    }
                }
                return objSS;

            } catch (e) {
                log.error("Errore nel POST", e);

                var response = ERR.create({
                    name: e.name || "UNEXPECTED_ERROR",
                    message: (
                        (typeof e.message === "string")
                            ? e.message
                            : (e.message && e.message.message)
                    ) || "Errore imprevisto",
                    cause: {
                        code: (e.cause && e.cause.code) || e.name || "UNKNOWN_ERROR",
                        name: (e.cause && e.cause.name) || e.name || "UNKNOWN",
                        message: (e.cause && e.cause.message) || e.message || "Errore interno",
                        stack: (e.cause && e.cause.stack) || (e.stack || []),
                        userFacing: true
                    },
                    notifyOff: true
                });

                throw response.cause;
            }
        };


        return { get, put, post }

    });