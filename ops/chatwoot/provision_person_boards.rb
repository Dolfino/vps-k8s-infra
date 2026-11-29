account = Account.find(1)
viewer = account.users.find_by!(email: 'davidsilva@ideiasmkt.com.br')
raise 'Unexpected initial viewer' unless viewer.id == 1

account.with_lock do
  ['analistas marketing', 'adm comercial'].each do |name|
    team = account.teams.find_or_initialize_by(name: name)
    if team.persisted? && team.team_members.where.not(user_id: viewer.id).exists?
      raise "Existing team #{name} has other members"
    end
    team.save! if team.new_record?
    team.team_members.find_or_create_by!(user_id: viewer.id)
    puts "#{name}: team #{team.id}, members #{team.members.ids.inspect}"
  end
end
