import DealDetailPage from "@/components/deal-detail";

// 1. Add 'async' to the function definition
export default async function page({ params }: { params: Promise<{ dealId: string }> }) {

  const { dealId } = await params;

  return(
    <>
    <DealDetailPage dealId={dealId} />
    </>
  )
  
}
