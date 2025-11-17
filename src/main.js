import { Actor } from 'apify';
import { actorStarter, pollResultsUntilDone } from './handlers.js';
import axios from 'axios';

await Actor.init();

let runInfo = null;
let apiToken = null;

Actor.on('aborting', async () => {
    console.log('aborting custom');
    console.log(runInfo, 'run info in aborting')
    if (runInfo) {
        console.log("Actor is aborting, stopping the run...");
        await axios.post(`https://api.apify.com/v2/actor-runs/${runInfo.runId}/abort`, {}, {
            headers: {
                'Authorization': `Bearer ${apiToken}`
            }
        });
    }
});

Actor.on('exit', async () => {
    console.log('exiting custom');
    console.log(runInfo, 'run info in exiting')
    if (runInfo) {
        console.log("Actor is exiting, stopping the run...");
        await axios.post(`https://api.apify.com/v2/actor-runs/${runInfo.runId}/abort`, {}, {
            headers: {
                'Authorization': `Bearer ${apiToken}`
            }
        });
    }
});

const input = await Actor.getInput();
if (!input) throw new Error('Input is missing!');

const { maxPlaceCount, city, state, maxReviewsCount, stopWords, apiAccessToken } = input;

apiToken = apiAccessToken;

const stopWordsStr = stopWords.map(w => `"${w}"`).join(', ');

const payload = {
    "categoryFilterWords": [
        "restaurant"
    ],
    "city": city.trim(),
    "countryCode": "us",
    "includeWebResults": false,
    "maxCrawledPlacesPerSearch": maxPlaceCount,
    "maxImages": 0,
    "maxReviews": maxReviewsCount,
    "reviewsFilterString": stopWordsStr,
    "scrapeContacts": true,
    "scrapeDirectories": false,
    "scrapeImageAuthors": false,
    "scrapePlaceDetailPage": false,
    "scrapeReviewsPersonalData": false,
    "scrapeTableReservationProvider": false,
    "searchMatching": "all",
    "skipClosedPlaces": false,
    "state": state.trim()
}

runInfo = await actorStarter(apiToken, payload);

const allScrapedDatasetName = `${city.trim().replace(/\s/g, '-')}-${state.trim()}-${Date.now()}`;

await pollResultsUntilDone(apiToken, runInfo.runId, runInfo.datasetId, allScrapedDatasetName);

await Actor.exit();