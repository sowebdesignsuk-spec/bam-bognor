import { redirect } from 'next/navigation'

/** Old address for editing an organisation: now part of "Manage my listing". */
export default async function OldOrganisationEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/members/listing/organisation/${id}`)
}
