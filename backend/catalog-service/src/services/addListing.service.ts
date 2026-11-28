import { client } from "../config/redis.js";
import { db } from "../prisma/db.js";
import type { Property } from "../schemas/property.schema.js";
import { replacePropertyImageUrls } from "./propertyImages.service.js";

export async function addListing(listingData: Property) {
  const { imageUrls, ...propertyData } = listingData;

  const property = await db.orm.public.Properties.create({
    ...propertyData,
    pricePerDay: String(propertyData.pricePerDay),
  });

  if (!property) {
    throw new Error("Failed to add the listing");
  }

  await replacePropertyImageUrls(property.id, imageUrls);

  await client.del(propertyData.hostId);
  await client.del(propertyData.location);

  return {
    ...property,
    imageUrls,
  };
}
