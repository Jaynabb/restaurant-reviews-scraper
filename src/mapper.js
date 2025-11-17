export function resultMapper(items) {
    return items.map(item => ({
        title: item.title || '',
        category: item.categoryName || '',
        categories: item.categories ? item.categories.join(', ') : '',
        postalCode: item.postalCode || '',
        address: item.address || '',
        phone: item.phone || '',
        emails: item.emails ? item.emails.join(', ') : '',
        website: item.website || null,
        reviews: item.reviews || [],
        googleMapUrl: item.placeId ? `https://www.google.com/maps/place/?q=place_id:${item.placeId}` : null
    }));
}