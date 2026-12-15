import AnnouncementBar from '@/components/layout/AnnouncementBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Materials from '@/components/home/Materials';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  title: 'Shop by Metal | Sushi Jewels',
  description: 'Explore fine jewellery by precious metal — Yellow Gold, White Gold, Rose Gold, Three Tone, and Heritage finishes.',
};

export default async function ShopByMetalPage() {
  const supabase = await createClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('id, name, slug, is_active').order('name'),
    supabase
      .from('products')
      .select('id, title, slug, image_url, material, category_id')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="pt-4">
        <Materials
          categories={(categories ?? []).filter((c) => c.is_active !== false)}
          products={products ?? []}
        />
      </main>
      <Footer />
    </>
  );
}
