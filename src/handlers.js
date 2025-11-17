import axios from "axios";
import { resultMapper } from './mapper.js';
import { googleMapsActorId } from './const.js';
import { Actor } from 'apify';

export async function actorStarter(apiToken, payload) {
    try {
        const response = await axios.post(
            `https://api.apify.com/v2/acts/${googleMapsActorId}/runs?token=${apiToken}`,
            payload,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${apiToken}`
                }
            }
        );

        const data = await response.data;

        const runId = data.data.id;
        const datasetId = data.data.defaultDatasetId;

        console.log("Actor started. Run ID:", runId);
        return { runId, datasetId };
    } catch (err) {
        console.error("Error starting actor:", err.message);
        return null;
    }
}

export async function pollResultsUntilDone(apiToken, runId, datasetId, allScrapedDatasetName) {
    try {

        let offset = 0;
        let isRunning = true;

        const allScrapedDataset = await Actor.openDataset(allScrapedDatasetName);

        while (isRunning) {

            const actorRunResponse = await axios.get(`https://api.apify.com/v2/actor-runs/${runId}`, {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${apiToken}`
                }
            });

            const actorRunResponseData = await actorRunResponse.data.data;

            const status = actorRunResponseData.status;
            isRunning = status === 'RUNNING' || status === 'READY';

            const { data: items } = await axios.get(`https://api.apify.com/v2/datasets/${datasetId}/items`, {
                params: {
                    offset,
                    limit: 10,
                    clean: true
                },
                headers: {
                    'Authorization': `Bearer ${apiToken}`
                }
            });

            if (items.length > 0) {
                const results = resultMapper(items);
                console.log(`Fetched ${items.length} items from dataset. Total: ${offset + items.length}`);
                await allScrapedDataset.pushData(results);
                const filtered = results.filter(item => item.reviews.length);
                if (filtered.length) {
                    await Actor.pushData(filtered);
                }
                offset += items.length;
            }

            if (isRunning) {
                await new Promise((resolve) => setTimeout(resolve, 10000));
            }
        }

        let finalBatchFetched = true;
        while (finalBatchFetched) {
            const { data: items } = await axios.get(`https://api.apify.com/v2/datasets/${datasetId}/items`, {
                params: {
                    offset,
                    limit: 10,
                    clean: true
                },
                headers: {
                    'Authorization': `Bearer ${apiToken}`
                }
            });

            if (items.length > 0) {
                const results = resultMapper(items);
                console.log(`(Final pass) Fetched ${items.length} items. Total: ${offset + items.length}`);
                await allScrapedDataset.pushData(results);
                const filtered = results.filter(item => item.reviews.length);
                if (filtered.length) {
                    await Actor.pushData(filtered);
                }
                offset += items.length;
            } else {
                finalBatchFetched = false;
            }
        }

        console.log("✅ Actor finished and all dataset items fetched.");

    } catch (err) {
        console.error("Error polling results:", err.message);
        throw err;
    }
}