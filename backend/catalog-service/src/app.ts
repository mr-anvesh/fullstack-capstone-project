import express from 'express';
import { addListingController } from './controllers/addListing.controller.js';
import { deleteListingController } from './controllers/deleteListing.controller.js';
import { getListingByUserController } from './controllers/getListingByUser.controller.js';
import { listingByIdController } from './controllers/listingById.controller.js';
import { listingsByLocationController } from './controllers/listingsByLocation.controller.js';
import { updateListingController } from './controllers/updateListing.controller.js';

const app = express();
const router = express.Router();

app.use(express.json());

router.post('/listings', addListingController);
router.get('/listings', listingsByLocationController);
router.get('/listings/user', getListingByUserController);
router.post('/listings/getdetails', listingByIdController);
router.patch('/listings/update', updateListingController);
router.post('/listings/delete', deleteListingController);

app.use(router);

export default app;


