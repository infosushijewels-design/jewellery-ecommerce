import AnnouncementBar from '@/components/layout/AnnouncementBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ShopByDiamond from '@/components/home/ShopByDiamond';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  title: 'Shop by Diamond | Sushi Jewels',
  description: 'Explore solitaire diamond jewellery by category.',
};

export default async function ShopByDiamondPage() {
  const supabase = await createClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('id, name, slug, is_active').order('name'),
    supabase
      .from('products')
      .select('id, title, slug, image_url, material, category_id')
      .ilike('title', '%solitaire%')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="pt-4">
        <ShopByDiamond
          categories={(categories ?? []).filter((c) => c.is_active !== false)}
          products={products ?? []}
        />
      </main>
      <Footer />
    </>
  );
}
